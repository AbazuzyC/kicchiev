const DB_NAME = "kicchiev_media_v1";
const STORE_NAME = "media";
const IDB_PREFIX = "idb:";

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB tidak tersedia."));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Gagal membuka IndexedDB."));
  });
}

export function isIndexedDbRef(src?: string | null): boolean {
  return Boolean(src && src.startsWith(IDB_PREFIX));
}

export async function saveMediaBlob(key: string, blob: Blob): Promise<string> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(blob, key);
    tx.oncomplete = () => {
      db.close();
      resolve(`${IDB_PREFIX}${key}`);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error("Gagal menyimpan file media."));
    };
  });
}

export async function getMediaBlob(refOrKey: string): Promise<Blob | null> {
  if (typeof indexedDB === "undefined") return null;
  const key = refOrKey.startsWith(IDB_PREFIX)
    ? refOrKey.slice(IDB_PREFIX.length)
    : refOrKey;
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as Blob | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error("Gagal membaca file media."));
    };
  });
}

export async function deleteMediaBlob(refOrKey?: string | null): Promise<void> {
  if (!refOrKey || !refOrKey.startsWith(IDB_PREFIX)) return;
  if (typeof indexedDB === "undefined") return;
  const key = refOrKey.slice(IDB_PREFIX.length);
  const db = await openMediaDb();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      resolve();
    };
  });
}

export async function clearAllMediaBlobs(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore cleanup errors
  }
}
