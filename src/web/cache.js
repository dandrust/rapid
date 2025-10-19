const DB_NAME = "rapidDb";
const STORE_NAME = "staticGtfs";
const KEY = "files";

/**
 * Open (or create) the IndexedDB database
 * @returns {Promise<IDBDatabase>}
 */
function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Get a stored set of static GTFS file content from IndexedDB
 * @returns {Promise<{'stops.txt': string, 'trips.txt': string, 'stop_times.txt': string, 'routes.txt': string, 'calendar_dates.txt': string}|null>}
 */
async function retrieveFromCache() {
  const db = await openDb();

  return new Promise((resolve, reject) => {

    const request = db
      .transaction(STORE_NAME, "readonly")
      .objectStore(STORE_NAME)
      .get(KEY);

    request.onsuccess = () => {
      const record = request.result;
      if (!record) {
        resolve(null); // nothing cached
        return;
      }

      if (record.ttl && Date.now() > record.ttl) {
        // TTL expired
        resolve(null);
        return;
      }

      resolve(record.content || null);
    };

    request.onerror = () => reject(request.error);
  });
}

/**
 * Save a set of static GTFS file content to IndexedDB
 * @param {Object<string, string>} file_contents - An object containing GTFS file contents
 * @returns {Promise<void>}
 */
async function storeInCache(file_contents) {
  const record = {
    content: file_contents,
    ttl: Date.now() + 7 * 24 * 60 * 60 * 1000, // 1 week TTL
  }

  const db = await openDb();

  return new Promise((resolve, reject) => {
    const request = db
      .transaction(STORE_NAME, "readwrite")
      .objectStore(STORE_NAME)
      .put(record, KEY);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export { retrieveFromCache, storeInCache };