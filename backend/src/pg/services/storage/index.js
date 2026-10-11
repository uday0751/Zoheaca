import { LocalStorageProvider } from './localStorageProvider.js';

// StorageProvider contract, implemented by LocalStorageProvider today:
//   save(buffer, { originalName, mimeType }) -> Promise<{ key, size }>
//   readStream(key) -> Promise<ReadableStream>
//   delete(key) -> Promise<void>
//
// Every document controller talks to this interface only — never to the
// filesystem directly — so swapping to S3 later is a one-file change: add
// an S3StorageProvider implementing the same three methods and select it
// below. No controller or route changes required.
const PROVIDER = process.env.MEDICAL_DOCUMENT_STORAGE || 'local';

function createProvider() {
  if (PROVIDER === 'local') return new LocalStorageProvider();
  throw new Error(`Unknown MEDICAL_DOCUMENT_STORAGE provider "${PROVIDER}" — only "local" is implemented; add an S3StorageProvider here when ready for private cloud storage.`);
}

export const storageProvider = createProvider();

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB, matches the Mongo-side limit
