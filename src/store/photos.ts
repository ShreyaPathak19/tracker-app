/* Progress photos stay on this device, in IndexedDB (localStorage is too small for images). */
export interface Photo {
  day: string;
  image: Blob;
}

const STORE = 'photos';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('after-hours', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'day' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = work(transaction.objectStore(STORE));
    transaction.oncomplete = () => {
      db.close();
      resolve(request.result);
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export const listPhotos = () => run('readonly', (store) => store.getAll() as IDBRequest<Photo[]>);

export const savePhoto = (photo: Photo) => run('readwrite', (store) => store.put(photo));
