const multer = require('multer');

const storage = multer.memoryStorage();

const uploadImage = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error('Only JPEG, PNG, and WebP images are allowed.');
      err.statusCode = 400;
      cb(err, false);
    }
  },
});

module.exports = { uploadImage };
