const Product = require('../models/Product');

function parseVariantsPayload(raw) {
  if (raw === undefined || raw === null || raw === '') return undefined;

  let list = raw;
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw);
    } catch {
      const err = new Error('Invalid variants JSON format.');
      err.statusCode = 400;
      throw err;
    }
  }

  if (!Array.isArray(list)) {
    const err = new Error('Variants must be an array.');
    err.statusCode = 400;
    throw err;
  }

  return list.map((entry) => {
    const item = {
      option: String(entry.option || '').trim(),
      size: String(entry.size || '').trim(),
      price: Number(entry.price),
      stock: Number(entry.stock ?? 0),
      isAvailable: entry.isAvailable === undefined ? true : Boolean(entry.isAvailable),
    };
    if (entry._id && /^[a-f\d]{24}$/i.test(String(entry._id))) {
      item._id = entry._id;
    }
    return item;
  });
}

function resolveProductVariant(product, { variantId, selectedOption = '', selectedSize = '' } = {}) {
  if (!product.hasVariants || !Array.isArray(product.variants) || product.variants.length === 0) {
    return {
      variant: null,
      unitPrice: Number(product.price),
      availableStock: product.isAvailable ? Number(product.stock || 0) : 0,
      selectedOption: '',
      selectedSize: '',
      error: null,
    };
  }

  let variant = null;
  if (variantId) {
    variant = product.variants.id(variantId);
  }

  if (!variant && (selectedOption || selectedSize)) {
    const optNorm = String(selectedOption || '').trim().toLowerCase();
    const sizeNorm = String(selectedSize || '').trim().toLowerCase();
    variant = product.variants.find(
      (v) =>
        String(v.option || '').trim().toLowerCase() === optNorm &&
        String(v.size || '').trim().toLowerCase() === sizeNorm
    );
  }

  if (!variant) {
    return {
      variant: null,
      unitPrice: 0,
      availableStock: 0,
      selectedOption: '',
      selectedSize: '',
      error: 'Please select a valid option and size for this item.',
    };
  }

  const available = product.isAvailable && variant.isAvailable !== false;
  return {
    variant,
    unitPrice: Number(variant.price),
    availableStock: available ? Number(variant.stock || 0) : 0,
    selectedOption: variant.option || '',
    selectedSize: variant.size || '',
    error: null,
  };
}

async function restoreOrderStock(order) {
  for (const item of order.items) {
    if (item.variantId) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, 'variants._id': item.variantId },
        {
          $inc: {
            'variants.$.stock': item.quantity,
            stock: item.quantity,
          },
        },
        { new: true }
      );
      if (updated) continue;
    }

    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity },
    });
  }
}

module.exports = {
  parseVariantsPayload,
  resolveProductVariant,
  restoreOrderStock,
};
