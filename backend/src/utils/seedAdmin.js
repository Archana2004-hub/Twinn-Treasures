const User = require('../models/User');

async function ensureAdminUser() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@twinntreasures.com')
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!ChangeMe';
  const adminName = process.env.ADMIN_NAME || 'Twinn Treasures Admin';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      isActive: true,
    });
  } else if (admin.role !== 'admin') {
    admin.role = 'admin';
    await admin.save();
  }

  return admin;
}

module.exports = { ensureAdminUser };
