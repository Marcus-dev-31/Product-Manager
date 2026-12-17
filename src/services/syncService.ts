import type { SyncQueueItem } from "./db.js";
import {
  getSyncQueue,
  removeSyncItem,
  getCachedProducts,
  updateCachedProduct,
  deleteCachedProduct,
  offlineDataBelongsToCurrentSession,
} from "./offlineProductService.js";
import { productApi, NetworkError, HttpError } from "./productService.js";

export interface SyncResult {
  // Cuántas operaciones llegaron al servidor.
  synced: number;
  // Nombres de los productos cuyos cambios el servidor rechazó.
  failed: string[];
}

// ─── Aviso a la pantalla ──────────────────────────────────────────────

const syncEvents = new EventTarget();
const SYNC_COMPLETE = "complete";

// Devuelve la función para dejar de escuchar (para el cleanup del useEffect).
export const onSyncComplete = (
  callback: (result: SyncResult) => void,
): (() => void) => {
  const handler = (event: Event) =>
    callback((event as CustomEvent<SyncResult>).detail);
  syncEvents.addEventListener(SYNC_COMPLETE, handler);
  return () => syncEvents.removeEventListener(SYNC_COMPLETE, handler);
};

// ─── Qué errores vale la pena reintentar ──────────────────────────────

// true  → cortamos la sync y la operación queda en la cola para la próxima.
// false → el servidor la rechazó y va a seguir rechazándola: se descarta.
const isRetryable = (error: unknown): boolean => {
  if (error instanceof NetworkError) return true;
  if (error instanceof HttpError) {
    return (
      error.status >= 500 || // servidor caído o con un error
      error.status === 401 || // sesión vencida: se reintenta al volver a entrar
      error.status === 408 || // timeout
      error.status === 429 // demasiados pedidos
    );
  }
  // Un error que no esperábamos: ante la duda, no se pierde nada.
  return true;
};

// ─── Envío de una operación ───────────────────────────────────────────

const sendOperation = async (item: SyncQueueItem): Promise<void> => {
  if (item.operation === "create") {
    // tempId es solo local: el servidor no lo conoce.
    const { tempId: _tempId, ...data } = item.payload;
    const created = await productApi.create(data);
    await updateCachedProduct(created);
    return;
  }

  if (item.operation === "update") {
    const { id, ...data } = item.payload;
    const updated = await productApi.update(id, data);
    await updateCachedProduct(updated);
    return;
  }

  const { id } = item.payload;
  try {
    await productApi.remove(id);
  } catch (error) {
    // Si ya no existe (lo borró otro usuario), el objetivo está cumplido.
    if (!(error instanceof HttpError && error.status === 404)) throw error;
  }
  await deleteCachedProduct(id);
};

// Para el toast: el nombre del producto afectado.
const productName = (
  item: SyncQueueItem,
  names: Map<string, string>,
): string => {
  if (item.operation === "create") return item.payload.name;
  return names.get(item.payload.id) ?? "un producto";
};

// ─── Sincronización ───────────────────────────────────────────────────

const runSync = async (): Promise<SyncResult> => {
  const result: SyncResult = { synced: 0, failed: [] };

  // Sin sesión, o con la sesión de otro negocio, la cola no se manda:
  // se crearía en el negocio equivocado. AuthContext la limpia o la
  // adopta al confirmar la sesión.
  if (!offlineDataBelongsToCurrentSession()) return result;

  const queue = await getSyncQueue();
  if (queue.length === 0) return result;

  const cached = await getCachedProducts();
  const names = new Map(cached.map((p) => [p.id, p.name]));

  // Una por una y en orden: el orden importa (crear antes de editar).
  for (const item of queue) {
    try {
      await sendOperation(item);
      await removeSyncItem(item.id!);
      result.synced++;
    } catch (error) {
      if (isRetryable(error)) break;
      console.error("El servidor rechazó una operación:", item, error);
      await removeSyncItem(item.id!);
      result.failed.push(productName(item, names));
    }
  }

  if (result.synced > 0 || result.failed.length > 0) {
    syncEvents.dispatchEvent(
      new CustomEvent<SyncResult>(SYNC_COMPLETE, { detail: result }),
    );
  }

  return result;
};

// Candado: si ya hay una sync en curso, devolvemos esa misma promesa en
// vez de arrancar otra. Así dos eventos "online" seguidos no mandan dos
// veces la misma cola.
let currentSync: Promise<SyncResult> | null = null;

export const syncWithServer = (): Promise<SyncResult> => {
  if (!currentSync) {
    currentSync = runSync().finally(() => {
      currentSync = null;
    });
  }
  return currentSync;
};

export const initSyncListener = (): void => {
  window.addEventListener("online", () => {
    syncWithServer().catch((error) =>
      console.error("Error sincronizando:", error),
    );
  });
};