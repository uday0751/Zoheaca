import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Deliberately a SEPARATE directory from the Mongo-era backend/uploads/ —
// the two systems never share storage, keeping the Mongo API's file
// access untouched while this one evolves independently.
const UPLOAD_DIR = path.join(__dirname, '..', '..', '..', '..', 'uploads-pg');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Implements the StorageProvider contract (see index.js) against the local
// filesystem. Never exposed via a public static mount — every read goes
// through an authenticated, authorization-checked controller.
export class LocalStorageProvider {
  name = 'local';

  async save(buffer, { originalName = '' } = {}) {
    const ext = path.extname(originalName);
    const key = `${Date.now()}-${crypto.randomBytes(16).toString('hex')}${ext}`;
    await fs.promises.writeFile(path.join(UPLOAD_DIR, key), buffer);
    return { key, size: buffer.length };
  }

  async readStream(key) {
    const filePath = path.join(UPLOAD_DIR, path.basename(key));
    if (!fs.existsSync(filePath)) {
      const err = new Error('File not found in storage');
      err.status = 404;
      throw err;
    }
    return fs.createReadStream(filePath);
  }

  async delete(key) {
    const filePath = path.join(UPLOAD_DIR, path.basename(key));
    await fs.promises.unlink(filePath).catch(() => {});
  }
}
