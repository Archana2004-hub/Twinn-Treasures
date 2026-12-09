const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_twinn_treasures_unit_tests_12345';
process.env.ADMIN_EMAIL = 'admin@twinntreasures.com';
process.env.ADMIN_PASSWORD = 'AdminPassword123!';
process.env.ADMIN_NAME = 'Twinn Treasures Admin';

const { createApp } = require('../src/app');
const { ensureAdminUser } = require('../src/utils/seedAdmin');

let mongoServer;
let app;
let adminToken;
let userToken;
let secondUserToken;
let bouquetProduct;
let frameProduct;
let orderId;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  await ensureAdminUser();
  app = createApp();
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

test('Health check responds with ok for Twinn Treasures API', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.service, 'Twinn Treasures API');
});

test('Auth & RBAC: Public registration always creates user role', async () => {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Priya Sharma',
    email: 'priya@example.com',
    password: 'Password123!',
    role: 'admin',
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'user');
  assert.ok(res.body.token);
  userToken = res.body.token;

  const second = await request(app).post('/api/auth/register').send({
    name: 'Karthik Raj',
    email: 'karthik@example.com',
    password: 'Password123!',
  });
  assert.equal(second.status, 201);
  secondUserToken = second.body.token;
});

test('Auth & RBAC: Restricted admin login separation', async () => {
  const userOnAdmin = await request(app).post('/api/auth/admin/login').send({
    email: 'priya@example.com',
    password: 'Password123!',
  });
  assert.equal(userOnAdmin.status, 403);

  const adminOnUser = await request(app).post('/api/auth/login').send({
    email: 'admin@twinntreasures.com',
    password: 'AdminPassword123!',
  });
  assert.equal(adminOnUser.status, 403);

  const adminLogin = await request(app).post('/api/auth/admin/login').send({
    email: 'admin@twinntreasures.com',
    password: 'AdminPassword123!',
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.body.user.role, 'admin');
  adminToken = adminLogin.body.token;
});

test('RBAC: Customer cannot access Admin product or order endpoints', async () => {
  const createRes = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      name: 'Unauthorized Gift',
      description: 'Should be blocked',
      price: 199,
      imageUrl: 'https://example.com/gift.jpg',
    });
  assert.equal(createRes.status, 403);

  const ordersRes = await request(app)
    .get('/api/admin/orders')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(ordersRes.status, 403);
});

test('Admin creates Rose Bouquet (Red/White/Yellow x 1/3/5/10 Roses) & Photo Frame sizes, and toggles option availability', async () => {
  const bouquetRes = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Fresh Rose Flower Bouquet',
      description: 'Rose bouquet with color & count options.',
      category: 'Flower Bouquets',
      brand: 'Twinn Treasures',
      hasVariants: true,
      variants: [
        { option: 'Red Rose', size: '1 Rose', price: 49, stock: 20, isAvailable: true },
        { option: 'Red Rose', size: '3 Roses', price: 100, stock: 15, isAvailable: true },
        { option: 'White Rose', size: '5 Roses', price: 150, stock: 10, isAvailable: true },
        { option: 'Yellow Rose', size: '10 Roses', price: 350, stock: 8, isAvailable: true },
      ],
      imageUrl: 'https://example.com/rose.jpg',
    });

  assert.equal(bouquetRes.status, 201);
  bouquetProduct = bouquetRes.body.product;
  assert.equal(bouquetProduct.price, 49);
  assert.equal(bouquetProduct.stock, 53);

  // Admin marks Yellow Rose variant unavailable
  const yellowVar = bouquetProduct.variants.find((v) => v.option === 'Yellow Rose');
  const toggleRes = await request(app)
    .patch(`/api/products/${bouquetProduct._id}/availability`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ variantId: yellowVar._id, isAvailable: false });
  assert.equal(toggleRes.status, 200);
  const updatedYellow = toggleRes.body.product.variants.find((v) => v.option === 'Yellow Rose');
  assert.equal(updatedYellow.isAvailable, false);
  assert.equal(toggleRes.body.product.stock, 45); // 53 - 8 unavailable

  const frameRes = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Custom Photo Frame',
      description: 'Multiple frame sizes with dynamic rates.',
      category: 'Photo Frames',
      brand: 'Twinn Treasures',
      isCustomizable: true,
      hasVariants: true,
      variants: [
        { option: 'Standard Frame', size: '6x8', price: 200, stock: 10, isAvailable: true },
        { option: 'Standard Frame', size: '12x18', price: 600, stock: 8, isAvailable: true },
        { option: 'Standard Frame', size: '14x20', price: 950, stock: 6, isAvailable: true },
      ],
      imageUrl: 'https://example.com/frame.jpg',
    });
  assert.equal(frameRes.status, 201);
  frameProduct = frameRes.body.product;
  assert.equal(frameProduct.price, 200);
});

test('Cart blocks unavailable color option & computes variant rates accurately', async () => {
  const yellowVar = bouquetProduct.variants.find((v) => v.option === 'Yellow Rose');
  const blockedRes = await request(app)
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ productId: bouquetProduct._id, variantId: yellowVar._id, quantity: 1 });
  assert.equal(blockedRes.status, 400);

  const red1Rose = bouquetProduct.variants[0]; // Red Rose, 1 Rose, 49
  const frame14x20 = frameProduct.variants[2]; // 14x20, 950

  const add1 = await request(app)
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      productId: bouquetProduct._id,
      variantId: red1Rose._id,
      quantity: 2,
    });
  assert.equal(add1.status, 200);
  assert.equal(add1.body.cart.subtotal, 98);

  const add2 = await request(app)
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      productId: frameProduct._id,
      variantId: frame14x20._id,
      customNote: 'Happy Anniversary',
      quantity: 1,
    });
  assert.equal(add2.status, 200);
  assert.equal(add2.body.cart.items.length, 2);
  assert.equal(add2.body.cart.subtotal, 1048); // 98 + 950
});

test('Checkout places COD order, updates Ready for Delivery status, and restores variant stock on cancel', async () => {
  const shippingAddress = {
    fullName: 'Priya Sharma',
    phone: '9876543210',
    street: '42 MG Road',
    city: 'Coimbatore',
    state: 'TN',
    postalCode: '641001',
  };

  const orderRes = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      paymentMethod: 'COD',
      shippingAddress,
      giftMessage: 'Surprise gift!',
      requestedDeliveryDate: '14 Dec 2026',
    });
  assert.equal(orderRes.status, 201);
  orderId = orderRes.body.order._id;
  assert.ok(orderRes.body.order.orderNumber.startsWith('TT-'));
  assert.equal(orderRes.body.order.totalAmount, 1048);
  assert.equal(orderRes.body.order.requestedDeliveryDate, '14 Dec 2026');

  // Admin accepts & updates to Ready for Delivery
  const confirmRes = await request(app)
    .patch(`/api/admin/orders/${orderId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Order Confirmed', note: 'Accepted by Twinn Treasures.' });
  assert.equal(confirmRes.status, 200);

  const readyRes = await request(app)
    .patch(`/api/admin/orders/${orderId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Ready for Delivery', note: 'Packed and ready!' });
  assert.equal(readyRes.status, 200);
  assert.equal(readyRes.body.order.status, 'Ready for Delivery');

  // Admin cancels -> restores variant stock
  const cancelRes = await request(app)
    .patch(`/api/admin/orders/${orderId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Cancelled', note: 'Customer requested cancel' });
  assert.equal(cancelRes.status, 200);

  const frameAfter = await request(app).get(`/api/products/${frameProduct._id}`);
  assert.equal(frameAfter.body.product.variants[2].stock, 6);
});

test('Admin manages Home Slide banners and public GET /api/banners returns only active slides', async () => {
  const createSlide = await request(app)
    .post('/api/banners')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      title: 'Rose Day Offer',
      subtitle: 'Red & White Roses',
      imageUrl: 'https://example.com/slide1.jpg',
      isActive: true,
    });
  assert.equal(createSlide.status, 201);
  const slideId = createSlide.body.banner._id;

  const publicRes = await request(app).get('/api/banners');
  assert.equal(publicRes.status, 200);
  assert.equal(publicRes.body.banners.length, 1);

  await request(app)
    .put(`/api/banners/${slideId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ isActive: false });

  const afterHide = await request(app).get('/api/banners');
  assert.equal(afterHide.body.banners.length, 0);

  const adminAll = await request(app)
    .get('/api/banners?includeInactive=true')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminAll.body.banners.length, 1);
});

test('Delivered orders older than 7 days are purged from history while Admin totalOrders & revenue stay intact', async () => {
  const Order = require('../src/models/Order');
  const red1Rose = bouquetProduct.variants[0];

  await request(app)
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ productId: bouquetProduct._id, variantId: red1Rose._id, quantity: 2 });

  const orderRes = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      paymentMethod: 'COD',
      shippingAddress: {
        fullName: 'Priya Sharma',
        phone: '9876543210',
        street: '42 MG Road',
        city: 'Coimbatore',
        state: 'TN',
        postalCode: '641001',
      },
    });
  assert.equal(orderRes.status, 201);
  const deliveredOrderId = orderRes.body.order._id;

  const deliverRes = await request(app)
    .patch(`/api/admin/orders/${deliveredOrderId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Delivered' });
  assert.equal(deliverRes.status, 200);

  // Simulate 8 days passing since delivery
  const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
  await Order.findByIdAndUpdate(deliveredOrderId, { deliveredAt: eightDaysAgo });

  // Customer order history should no longer contain the 8-day-old delivered order
  const myOrdersRes = await request(app)
    .get('/api/orders/my')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(myOrdersRes.status, 200);
  assert.equal(
    myOrdersRes.body.orders.some((o) => o._id === deliveredOrderId),
    false
  );

  // Admin order list removes it from active list, but stats.totalOrders & deliveredOrders preserve it
  const adminOrdersRes = await request(app)
    .get('/api/admin/orders')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminOrdersRes.status, 200);
  assert.equal(
    adminOrdersRes.body.orders.some((o) => o._id === deliveredOrderId),
    false
  );
  assert.equal(adminOrdersRes.body.stats.totalOrders, 2); // 1 cancelled + 1 archived delivered
  assert.equal(adminOrdersRes.body.stats.deliveredOrders, 1);
  assert.equal(adminOrdersRes.body.stats.totalRevenue, 98);
});

test('Customers can post reviews and Admin can moderate/delete any review', async () => {
  const postRes = await request(app)
    .post('/api/reviews')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      rating: 5,
      comment: 'Fresh roses and beautiful packaging!',
      productId: bouquetProduct._id,
    });
  assert.equal(postRes.status, 201);
  const reviewId = postRes.body.review._id;
  assert.equal(postRes.body.review.productName, 'Fresh Rose Flower Bouquet');

  const listRes = await request(app).get('/api/reviews');
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.totalReviews, 1);
  assert.equal(listRes.body.averageRating, 5);

  // Another customer cannot delete someone else's review
  const forbiddenDel = await request(app)
    .delete(`/api/reviews/${reviewId}`)
    .set('Authorization', `Bearer ${secondUserToken}`);
  assert.equal(forbiddenDel.status, 403);

  // Admin can delete any review
  const adminDel = await request(app)
    .delete(`/api/reviews/${reviewId}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminDel.status, 200);

  const afterDel = await request(app).get('/api/reviews');
  assert.equal(afterDel.body.totalReviews, 0);
});

test('Admin can toggle WhatsApp availability (9788389197) while customers cannot', async () => {
  const initialRes = await request(app).get('/api/settings');
  assert.equal(initialRes.status, 200);
  assert.equal(initialRes.body.settings.whatsappEnabled, true);
  assert.equal(initialRes.body.settings.whatsappDisplay, '9788389197');
  assert.equal(initialRes.body.settings.whatsappNumber, '919788389197');

  const userBlocked = await request(app)
    .put('/api/settings/whatsapp')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ whatsappEnabled: false });
  assert.equal(userBlocked.status, 403);

  const adminDisable = await request(app)
    .put('/api/settings/whatsapp')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ whatsappEnabled: false });
  assert.equal(adminDisable.status, 200);
  assert.equal(adminDisable.body.settings.whatsappEnabled, false);

  const afterCheck = await request(app).get('/api/settings');
  assert.equal(afterCheck.body.settings.whatsappEnabled, false);
});
