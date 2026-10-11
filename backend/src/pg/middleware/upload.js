import multer from 'multer';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from '../services/storage/index.js';

// Memory storage: multer only parses the multipart body into a buffer.
// Persisting it is the storage provider's job (services/storage/index.js),
// which is what keeps storage swappable behind one abstraction.
function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(new Error('Only PDF, PNG, JPG, or WEBP files are allowed'));
  }
  cb(null, true);
}

export const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

// Multer's own errors (oversized file, disallowed type) don't carry an
// HTTP status the shared errorHandler understands — surface them as a
// clean 400 instead of falling through to a generic 500.
export function uploadSingle(fieldName) {
  const middleware = upload.single(fieldName);
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (err) return res.status(400).json({ message: err.message });
      next();
    });
  };
}
