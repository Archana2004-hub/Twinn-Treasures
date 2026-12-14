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

function parseGalleryImagesPayload(raw) {
  if (raw === undefined || raw === null || raw === '') return undefined;

  let list = raw;
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw);
    } catch {
      const err = new Error('Invalid images JSON format.');
      err.statusCode = 400;
      throw err;
    }
  }

  if (!Array.isArray(list)) {
    const err = new Error('Images must be an array.');
    err.statusCode = 400;
    throw err;
  }

  return list
    .filter((entry) => entry && String(entry.url || '').trim())
    .map((entry) => {
      const item = {
        url: String(entry.url).trim(),
        publicId: String(entry.publicId || '').trim(),
        optionTag: String(entry.optionTag || '').trim(),
      };
      if (entry._id && /^[a-f\d]{24}$/i.test(String(entry._id))) {
        item._id = entry._id;
      }
      return item;
    });
}

function parseJsonObject(raw, label) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  let obj = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      const err = new Error(`Invalid ${label} JSON format.`);
      err.statusCode = 400;
      throw err;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    const err = new Error(`${label} must be an object.`);
    err.statusCode = 400;
    throw err;
  }
  return obj;
}

function parseBouquetConfigPayload(raw) {
  const obj = parseJsonObject(raw, 'bouquetConfig');
  if (!obj) return undefined;

  const mapId = (entry) =>
    entry._id && /^[a-f\d]{24}$/i.test(String(entry._id)) ? { _id: entry._id } : {};

  return {
    enabled: Boolean(obj.enabled),
    types: Array.isArray(obj.types)
      ? obj.types
          .filter((t) => String(t?.name || '').trim())
          .map((t) => ({
            ...mapId(t),
            name: String(t.name).trim(),
            perRosePrice: Math.max(0, Number(t.perRosePrice ?? 30) || 0),
            photoExtraPrice: Math.max(0, Number(t.photoExtraPrice ?? 100) || 0),
            chocolateExtraPrice: Math.max(0, Number(t.chocolateExtraPrice ?? 120) || 0),
            customBasePrice: Math.max(0, Number(t.customBasePrice ?? 50) || 0),
            minRoses: Math.max(1, parseInt(t.minRoses ?? 1, 10) || 1),
            maxRoses: Math.max(1, parseInt(t.maxRoses ?? 50, 10) || 50),
            isAvailable: t.isAvailable === undefined ? true : Boolean(t.isAvailable),
          }))
      : [],
    colors: Array.isArray(obj.colors)
      ? obj.colors
          .filter((c) => String(c?.name || '').trim())
          .map((c) => ({
            ...mapId(c),
            name: String(c.name).trim(),
            isAvailable: c.isAvailable === undefined ? true : Boolean(c.isAvailable),
          }))
      : [],
    customItems: Array.isArray(obj.customItems)
      ? obj.customItems
          .filter((it) => String(it?.name || '').trim())
          .map((it) => ({
            ...mapId(it),
            name: String(it.name).trim(),
            price: Math.max(0, Number(it.price ?? 0) || 0),
            isAvailable: it.isAvailable === undefined ? true : Boolean(it.isAvailable),
          }))
      : [],
  };
}

function parseHamperConfigPayload(raw) {
  const obj = parseJsonObject(raw, 'hamperConfig');
  if (!obj) return undefined;

  const mapId = (entry) =>
    entry._id && /^[a-f\d]{24}$/i.test(String(entry._id)) ? { _id: entry._id } : {};

  return {
    enabled: Boolean(obj.enabled),
    allowCustomOption:
      obj.allowCustomOption === undefined ? true : Boolean(obj.allowCustomOption),
    groups: Array.isArray(obj.groups)
      ? obj.groups
          .filter((g) => String(g?.name || '').trim())
          .map((g) => ({
            ...mapId(g),
            name: String(g.name).trim(),
            basePrice: Math.max(0, Number(g.basePrice ?? 0) || 0),
            customExtraPrice: Math.max(0, Number(g.customExtraPrice ?? 0) || 0),
            isAvailable: g.isAvailable === undefined ? true : Boolean(g.isAvailable),
            items: Array.isArray(g.items)
              ? g.items
                  .filter((it) => String(it?.name || '').trim())
                  .map((it) => ({
                    ...mapId(it),
                    name: String(it.name).trim(),
                    price: Math.max(0, Number(it.price ?? 0) || 0),
                    isAvailable: it.isAvailable === undefined ? true : Boolean(it.isAvailable),
                  }))
              : [],
          }))
      : [],
  };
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

const BOUQUET_STYLE_MAP = {
  'add rose': 'Add Rose',
  'rose with photo': 'Rose with Photo',
  'rose with chocolate': 'Rose with Chocolate',
  customized: 'Customized',
};

function dedupeSelectedAddons(rawAddons, catalogItems) {
  if (!Array.isArray(rawAddons) || rawAddons.length === 0) return [];
  const byName = new Map();
  for (const item of catalogItems || []) {
    if (item.isAvailable !== false) {
      byName.set(String(item.name || '').trim().toLowerCase(), item);
    }
  }
  const byKey = new Map();
  for (const entry of rawAddons) {
    const rawName = typeof entry === 'string' ? entry : entry?.name;
    const key = String(rawName || '').trim().toLowerCase();
    if (!key) continue;
    const match = byName.get(key);
    if (!match) {
      return { error: `Selected custom item "${rawName}" is not available.` };
    }
    const rawQty =
      typeof entry === 'object' && entry !== null && entry.quantity !== undefined
        ? parseInt(entry.quantity, 10)
        : 1;
    if (Number.isNaN(rawQty) || rawQty < 1 || rawQty > 50) {
      return { error: `Quantity for "${match.name}" must be between 1 and 50.` };
    }
    const prev = byKey.get(key);
    byKey.set(key, {
      name: match.name,
      price: Number(match.price || 0),
      quantity: Math.min(50, (prev ? prev.quantity : 0) + rawQty),
    });
  }
  return Array.from(byKey.values());
}

function resolveProductSelection(
  product,
  { variantId = null, selectedOption = '', selectedSize = '', builderConfig = null } = {}
) {
  if (product.bouquetConfig && product.bouquetConfig.enabled) {
    const cfg = builderConfig || {};
    const typeNameNorm = String(cfg.bouquetType || '').trim().toLowerCase();
    const typeObj = (product.bouquetConfig.types || []).find(
      (t) => String(t.name || '').trim().toLowerCase() === typeNameNorm
    );
    if (!typeObj) {
      return { error: 'Please select Natural or Artificial bouquet.' };
    }
    if (typeObj.isAvailable === false) {
      return { error: `${typeObj.name} bouquet is currently unavailable.` };
    }

    const styleKey = String(cfg.bouquetStyle || 'Add Rose').trim().toLowerCase();
    const canonicalStyle = BOUQUET_STYLE_MAP[styleKey];
    if (!canonicalStyle) {
      return { error: 'Please choose a valid bouquet option (Add Rose, Rose with Photo, Rose with Chocolate, or Customized).' };
    }

    const minRoses = Math.max(1, Number(typeObj.minRoses || 1));
    const maxRoses = Math.max(minRoses, Number(typeObj.maxRoses || 50));

    let colorName = '';
    let verifiedColorQuantities = [];
    let rawCount =
      cfg.roseCount !== undefined && cfg.roseCount !== null
        ? parseInt(cfg.roseCount, 10)
        : minRoses;

    const colors = product.bouquetConfig.colors || [];
    const reqColorQtys = Array.isArray(cfg.colorQuantities)
      ? cfg.colorQuantities.filter((c) => Number(c?.quantity || 0) > 0)
      : [];

    if (reqColorQtys.length > 0 && colors.length > 0) {
      const colorMap = new Map(
        colors.map((c) => [String(c.name || '').trim().toLowerCase(), c])
      );
      const mergedColors = new Map();
      for (const entry of reqColorQtys) {
        const cKey = String(entry.name || '').trim().toLowerCase();
        const matched = colorMap.get(cKey);
        if (!matched || matched.isAvailable === false) {
          return { error: `Selected color "${entry.name}" is currently unavailable.` };
        }
        const qty = parseInt(entry.quantity, 10);
        if (Number.isNaN(qty) || qty < 1 || qty > maxRoses) {
          return { error: `Rose count for ${matched.name} must be between 1 and ${maxRoses}.` };
        }
        mergedColors.set(cKey, {
          name: matched.name,
          quantity: (mergedColors.get(cKey)?.quantity || 0) + qty,
        });
      }
      verifiedColorQuantities = Array.from(mergedColors.values());
      rawCount = verifiedColorQuantities.reduce((s, c) => s + c.quantity, 0);
      colorName = verifiedColorQuantities.map((c) => `${c.quantity} ${c.name}`).join(', ');
    } else if (colors.length > 0) {
      const availColors = colors.filter((c) => c.isAvailable !== false);
      if (availColors.length === 0) {
        return { error: 'No rose colors are currently available.' };
      }
      if (cfg.roseColor) {
        const matchedColor = colors.find(
          (c) => String(c.name || '').trim().toLowerCase() === String(cfg.roseColor).trim().toLowerCase()
        );
        if (!matchedColor || matchedColor.isAvailable === false) {
          return { error: `Selected color "${cfg.roseColor}" is currently unavailable.` };
        }
        colorName = matchedColor.name;
      } else {
        colorName = availColors[0].name;
      }
    }

    if (Number.isNaN(rawCount)) {
      return { error: 'Please enter a valid rose count.' };
    }

    let verifiedAddons = [];
    if (canonicalStyle === 'Customized' || (Array.isArray(cfg.selectedAddons) && cfg.selectedAddons.length > 0)) {
      const result = dedupeSelectedAddons(cfg.selectedAddons || [], product.bouquetConfig.customItems || []);
      if (result.error) return { error: result.error };
      verifiedAddons = result;
    }

    if (canonicalStyle === 'Customized') {
      if (rawCount < 0 || rawCount > maxRoses) {
        return { error: `Total rose count must be between 0 and ${maxRoses}.` };
      }
      if (rawCount === 0 && verifiedAddons.length === 0 && Number(typeObj.customBasePrice || 0) <= 0) {
        return { error: 'Please select at least 1 rose or a custom add-on item.' };
      }
    } else if (rawCount < minRoses || rawCount > maxRoses) {
      return { error: `Total rose count must be between ${minRoses} and ${maxRoses} roses.` };
    }

    const roseTotal = rawCount * Number(typeObj.perRosePrice || 0);
    const addonsTotal = verifiedAddons.reduce(
      (s, a) => s + Number(a.price || 0) * Number(a.quantity || 1),
      0
    );
    let unitPrice = roseTotal;
    if (canonicalStyle === 'Rose with Photo') {
      unitPrice = roseTotal + Number(typeObj.photoExtraPrice || 0);
    } else if (canonicalStyle === 'Rose with Chocolate') {
      unitPrice = roseTotal + Number(typeObj.chocolateExtraPrice || 0);
    } else if (canonicalStyle === 'Customized') {
      unitPrice = Number(typeObj.customBasePrice || 0) + roseTotal + addonsTotal;
    }

    const summaryOption = [typeObj.name, colorName].filter(Boolean).join(' • ');
    const addonNames = verifiedAddons
      .map((a) => (a.quantity > 1 ? `${a.quantity}x ${a.name}` : a.name))
      .join(', ');
    const roseText = `${rawCount} ${rawCount === 1 ? 'Rose' : 'Roses'}`;
    const summarySize =
      canonicalStyle === 'Customized'
        ? `Customized (${roseText}${addonNames ? ` + ${addonNames}` : ''})`
        : `${canonicalStyle} (${roseText})`;

    return {
      variant: null,
      unitPrice: Number(unitPrice.toFixed(2)),
      availableStock: product.isAvailable ? Number(product.stock || 0) : 0,
      selectedOption: summaryOption,
      selectedSize: summarySize,
      builderConfig: {
        mode: 'bouquet',
        bouquetType: typeObj.name,
        bouquetStyle: canonicalStyle,
        roseColor: colorName,
        roseCount: rawCount,
        colorQuantities: verifiedColorQuantities,
        hamperGroup: '',
        isCustomized: canonicalStyle === 'Customized',
        selectedAddons: verifiedAddons,
      },
      error: null,
    };
  }

  if (product.hamperConfig && product.hamperConfig.enabled) {
    const cfg = builderConfig || {};
    const groupNorm = String(cfg.hamperGroup || '').trim().toLowerCase();
    const groupObj = (product.hamperConfig.groups || []).find(
      (g) => String(g.name || '').trim().toLowerCase() === groupNorm
    );
    if (!groupObj) {
      return { error: 'Please select a hamper / box option.' };
    }
    if (groupObj.isAvailable === false) {
      return { error: `${groupObj.name} is currently unavailable.` };
    }

    const addonsRes = dedupeSelectedAddons(cfg.selectedAddons || [], groupObj.items || []);
    if (addonsRes.error) return { error: addonsRes.error };

    const isCustomized = Boolean(
      cfg.isCustomized && product.hamperConfig.allowCustomOption !== false
    );
    if (addonsRes.length === 0 && !isCustomized) {
      return { error: 'Please tick at least one item or choose Customized.' };
    }

    const addonsTotal = addonsRes.reduce(
      (s, a) => s + Number(a.price || 0) * Number(a.quantity || 1),
      0
    );
    const unitPrice =
      Number(groupObj.basePrice || 0) +
      addonsTotal +
      (isCustomized ? Number(groupObj.customExtraPrice || 0) : 0);

    const groupTitle = ['girls', 'boys'].includes(groupObj.name.trim().toLowerCase())
      ? `${groupObj.name} Hamper`
      : groupObj.name;
    const summaryOption = `${groupTitle}${isCustomized ? ' • Customized' : ''}`;
    const summarySize =
      addonsRes.length > 0
        ? addonsRes
            .map((a) => (a.quantity > 1 ? `${a.quantity}x ${a.name}` : a.name))
            .join(', ')
        : 'Customized Selection';

    return {
      variant: null,
      unitPrice: Number(unitPrice.toFixed(2)),
      availableStock: product.isAvailable ? Number(product.stock || 0) : 0,
      selectedOption: summaryOption,
      selectedSize: summarySize,
      builderConfig: {
        mode: 'hamper',
        bouquetType: '',
        bouquetStyle: '',
        roseColor: '',
        roseCount: 0,
        colorQuantities: [],
        hamperGroup: groupObj.name,
        isCustomized,
        selectedAddons: addonsRes,
      },
      error: null,
    };
  }

  const base = resolveProductVariant(product, { variantId, selectedOption, selectedSize });
  return { ...base, builderConfig: undefined };
}

function buildSelectionKey(productId, variantId, customNote, builderConfig) {
  const noteNorm = String(customNote || '').trim();
  const varStr = variantId ? String(variantId) : '';
  if (!builderConfig || !builderConfig.mode) {
    return `${productId}|${varStr}|${noteNorm}`;
  }
  const addonKey = (builderConfig.selectedAddons || [])
    .map((a) => `${String(a.name || '').trim().toLowerCase()}:${Number(a.quantity || 1)}`)
    .sort()
    .join(',');
  const colorKey = (builderConfig.colorQuantities || [])
    .map((c) => `${String(c.name || '').trim().toLowerCase()}:${Number(c.quantity || 0)}`)
    .sort()
    .join(',');
  return [
    productId,
    builderConfig.mode,
    builderConfig.bouquetType || '',
    builderConfig.bouquetStyle || '',
    colorKey || builderConfig.roseColor || '',
    String(builderConfig.roseCount || 0),
    builderConfig.hamperGroup || '',
    builderConfig.isCustomized ? '1' : '0',
    addonKey,
    noteNorm,
  ].join('|');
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
  parseGalleryImagesPayload,
  parseBouquetConfigPayload,
  parseHamperConfigPayload,
  resolveProductVariant,
  resolveProductSelection,
  buildSelectionKey,
  restoreOrderStock,
};
