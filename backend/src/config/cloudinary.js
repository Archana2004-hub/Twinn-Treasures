const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { v2: cloudinary } = require('cloudinary');

function isConfigured() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return false;
  }
  if (
    CLOUDINARY_CLOUD_NAME === 'your_cloud_name' ||
    CLOUDINARY_API_KEY === 'your_api_key' ||
    CLOUDINARY_API_SECRET === 'your_api_secret'
  ) {
    return false;
  }
  return true;
}

function configureCloudinary() {
  if (!isConfigured()) {
    return false;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  return true;
}

function extensionFromMime(mimeType) {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return 'jpg';
}

async function uploadBufferToCloudinary(
  buffer,
  folder = 'twinn-treasures/products',
  options = {}
) {
  if (configureCloudinary()) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ width: 1000, height: 1000, crop: 'limit', quality: 'auto' }],
        },
        (err, result) => {
          if (err) return reject(err);
          return resolve({
            imageUrl: result.secure_url,
            imagePublicId: result.public_id,
          });
        }
      );

      uploadStream.end(buffer);
    });
  }

  // Local disk fallback when Cloudinary credentials are not set
  const uploadsDir = path.join(__dirname, '..', '..', 'uploads', 'products');
  fs.mkdirSync(uploadsDir, { recursive: true });

  const ext = extensionFromMime(options.mimeType);
  const filename = `product-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const fullPath = path.join(uploadsDir, filename);
  fs.writeFileSync(fullPath, buffer);

  const baseUrl = options.baseUrl || `http://localhost:${process.env.PORT || 5000}`;
  return {
    imageUrl: `${baseUrl}/uploads/products/${filename}`,
    imagePublicId: `local:${filename}`,
  };
}

async function deleteFromCloudinary(publicId) {
  if (!publicId) return;

  if (publicId.startsWith('local:')) {
    const filename = publicId.slice('local:'.length);
    const fullPath = path.join(__dirname, '..', '..', 'uploads', 'products', filename);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
    return;
  }

  if (!configureCloudinary()) return;
  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
      invalidate: true,
    });
  } catch (err) {
    console.error('Cloudinary destroy failed for', publicId, err?.message || err);
  }
}

module.exports = {
  isConfigured,
  configureCloudinary,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};
