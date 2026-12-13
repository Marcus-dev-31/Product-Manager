import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type {
  Product,
  CreateProductData,
  UpdateProductData,
} from "./productService.js";

const DB_NAME = "precify-db";
const DB_VERSION = 1;

// ─── Operaciones de la cola de sincronización ─────────────────────────
//
// Cada operación tiene su propio tipo de payload. Al ser una unión
// "discriminada" por operation, TypeScript sabe qué payload hay adentro
// después de un if (item.operation === "create"), sin casts.
//
// Son solo tipos: lo que se guarda en IndexedDB no cambia de forma, así
// que no hace falta subir DB_VERSION.

// tempId es el id offline-... que se le muestra al usuario mientras el
// producto no existe en el servidor. Puede faltar en creates encolados
// con la versión anterior de la app.
export type CreatePayload = CreateProductData & { tempId?: string };
export type UpdatePayload = UpdateProductData & { id: string };
export type DeletePayload = { id: string };

interface QueueItemBase {
  id?: number;
  timestamp: number;
}

export type SyncQueueItem =
  | (QueueItemBase & { operation: "create"; payload: CreatePayload })
  | (QueueItemBase & { operation: "update"; payload: UpdatePayload })
  | (QueueItemBase & { operation: "delete"; payload: DeletePayload });

interface PrecifyDB extends DBSchema {
  products: {
    key: string;
    value: Product;
  };
  syncQueue: {
    key: number;
    value: SyncQueueItem;
  };
}

let dbInstance: IDBPDatabase<PrecifyDB> | null = null;

export const getDB = async (): Promise<IDBPDatabase<PrecifyDB>> => {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<PrecifyDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("products")) {
        db.createObjectStore("products", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("syncQueue")) {
        db.createObjectStore("syncQueue", {
          keyPath: "id",
          autoIncrement: true,
        });
      }
    },
  });

  return dbInstance;
};