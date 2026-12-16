/**
 * Luu du an vao IndexedDB cua trinh duyet (theo ten + dung luong + ngay sua
 * cua file), de mo lai cung video thi khong phai phan tich va sua lai tu dau.
 * Video khong duoc luu — chi luu chu, thoi gian, vi tri.
 */
import type { Project } from "./types";

const DB = "text3d-studio";
const STORE = "projects";

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

export async function loadProject(key: string): Promise<(Project & { savedAt: number }) | null> {
  try {
    const db = await open();
    return await new Promise((res) => {
      const req = db.transaction(STORE).objectStore(STORE).get(key);
      req.onsuccess = () => res(req.result ?? null);
      req.onerror = () => res(null);
    });
  } catch {
    return null;
  }
}

export async function saveProject(p: Project) {
  try {
    const db = await open();
    await new Promise<void>((res) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put({ ...p, savedAt: Date.now() }, p.fileKey);
      tx.oncomplete = () => res();
      tx.onerror = () => res();
    });
  } catch {
    /* che do an danh / het cho: bo qua, khong lam hong phien */
  }
}
