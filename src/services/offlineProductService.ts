import { getDB, type SyncQueueItem } from "./db.js";
import type {
  Product,
  CreateProductData,
  UpdateProductData,
} from "./productService.js";

// ─── Cómo se guardan los datos offline ────────────────────────────────
//
// La caché ("products") guarda siempre la última foto que vino del
// servidor. Lo que el usuario hizo sin conexión vive solo en la cola
// ("syncQueue"). Lo que se muestra en pantalla es la caché con la cola
// aplicada encima (ver getLocalProducts). Así una nunca pisa a la otra.

const OFFLINE_PREFIX = "offline-";

export const isOfflineId = (id: string): boolean =>
  id.startsWith(OFFLINE_PREFIX);

// ─── Caché de productos (foto del servidor) ───────────────────────────

export const getCachedProducts = async (): Promise<Product[]> => {
  const db = await getDB();
  return db.getAll("products");
};

export const cacheProducts = async (products: Product[]): Promise<void> => {
  const db = await getDB();
  const tx = db.transaction("products", "readwrite");
  await tx.store.clear();
  await Promise.all(products.map((p) => tx.store.put(p)));
  await tx.done;
};

export const updateCachedProduct = async (product: Product): Promise<void> => {
  const db = await getDB();
  await db.put("products", product);
};

export const deleteCachedProduct = async (id: string): Promise<void> => {
  const db = await getDB();
  await db.delete("products", id);
};

// ─── Cola de sincronización ───────────────────────────────────────────

// getAll devuelve los items ordenados por su clave autoincremental,
// o sea, en el orden en que se encolaron.
export const getSyncQueue = async (): Promise<SyncQueueItem[]> => {
  const db = await getDB();
  return db.getAll("syncQueue");
};

export const removeSyncItem = async (id: number): Promise<void> => {
  const db = await getDB();
  await db.delete("syncQueue", id);
};

export const enqueueCreate = async (
  tempId: string,
  data: CreateProductData,
): Promise<void> => {
  const db = await getDB();
  await db.add("syncQueue", {
    operation: "create",
    payload: { ...data, tempId },
    timestamp: Date.now(),
  });
};

// Id con el que se muestra en pantalla un producto creado sin conexión.
// Los creates de la versión anterior no tienen tempId: les armamos uno
// estable a partir de su clave en la cola.
const pendingCreateId = (
  item: Extract<SyncQueueItem, { operation: "create" }>,
): string => item.payload.tempId ?? `${OFFLINE_PREFIX}legacy-${item.id}`;

// Busca el create pendiente de un producto creado sin conexión.
const findPendingCreate = (items: SyncQueueItem[], tempId: string) =>
  items.find(
    (item) => item.operation === "create" && pendingCreateId(item) === tempId,
  );

// Si el producto todavía no existe en el servidor (id offline-...),
// no se encola un update: se corrige el create pendiente, para que el
// servidor nunca reciba un id que no conoce.
export const enqueueUpdate = async (
  id: string,
  data: UpdateProductData,
): Promise<void> => {
  const db = await getDB();
  const tx = db.transaction("syncQueue", "readwrite");

  if (isOfflineId(id)) {
    const pendingCreate = findPendingCreate(await tx.store.getAll(), id);
    if (pendingCreate?.operation === "create") {
      await tx.store.put({
        ...pendingCreate,
        payload: {
          ...pendingCreate.payload,
          price: data.price,
          // null (sacar el unitario) en un alta es simplemente no tenerlo.
          unitPrice:
            data.unitPrice === undefined
              ? pendingCreate.payload.unitPrice
              : (data.unitPrice ?? undefined),
        },
      });
    }
  } else {
    await tx.store.add({
      operation: "update",
      payload: { ...data, id },
      timestamp: Date.now(),
    });
  }

  await tx.done;
};

// Mismo criterio: borrar un producto creado sin conexión es sacar su
// create de la cola. No hay nada que avisarle al servidor.
export const enqueueDelete = async (id: string): Promise<void> => {
  const db = await getDB();
  const tx = db.transaction("syncQueue", "readwrite");

  if (isOfflineId(id)) {
    const pendingCreate = findPendingCreate(await tx.store.getAll(), id);
    if (pendingCreate?.id !== undefined) {
      await tx.store.delete(pendingCreate.id);
    }
  } else {
    await tx.store.add({
      operation: "delete",
      payload: { id },
      timestamp: Date.now(),
    });
  }

  await tx.done;
};

// ─── Productos optimistas ─────────────────────────────────────────────

export const newOfflineId = (): string =>
  `${OFFLINE_PREFIX}${crypto.randomUUID()}`;

export const createOptimisticProduct = (
  data: CreateProductData,
  businessId: string,
  id: string,
  timestamp: number = Date.now(),
): Product => {
  const date = new Date(timestamp).toISOString();
  return {
    id,
    name: data.name,
    price: data.price,
    unitPrice: data.unitPrice,
    businessId,
    createdAt: date,
    updatedAt: date,
    historyCount: 0,
  };
};

// Aplica un cambio de precio igual que el servidor: unitPrice undefined
// conserva el que tenía, null lo saca y un número lo reemplaza.
export const applyUpdate = (
  product: Product,
  data: UpdateProductData,
  timestamp: number = Date.now(),
): Product => ({
  ...product,
  price: data.price,
  unitPrice: data.unitPrice === undefined ? product.unitPrice : data.unitPrice,
  updatedAt: new Date(timestamp).toISOString(),
  historyCount:
    data.price !== product.price
      ? (product.historyCount ?? 0) + 1
      : (product.historyCount ?? 0),
});

// Toma la lista del servidor (o de la caché) y le aplica encima lo que
// sigue pendiente en la cola, en orden.
export const applyPendingOperations = (
  products: Product[],
  queue: SyncQueueItem[],
): Product[] => {
  const businessId = localStorage.getItem("businessId") ?? "";
  let result = [...products];

  for (const item of queue) {
    if (item.operation === "create") {
      const { tempId: _tempId, ...data } = item.payload;
      const id = pendingCreateId(item);
      if (!result.some((p) => p.id === id)) {
        // Al principio, igual que el servidor (createdAt desc).
        result = [
          createOptimisticProduct(data, businessId, id, item.timestamp),
          ...result,
        ];
      }
    }

    if (item.operation === "update") {
      const { id, ...data } = item.payload;
      result = result.map((p) =>
        p.id === id ? applyUpdate(p, data, item.timestamp) : p,
      );
    }

    if (item.operation === "delete") {
      const { id } = item.payload;
      result = result.filter((p) => p.id !== id);
    }
  }

  return result;
};

// ─── De qué negocio son los datos offline ─────────────────────────────
//
// IndexedDB no sabe de sesiones: si en el mismo celular entra alguien de
// otro negocio, vería la caché y mandaría la cola del anterior. Por eso
// guardamos el businessId del negocio dueño de los datos y lo comparamos
// en cada inicio de sesión.
//
// La marca es el NEGOCIO y no la persona: dos usuarios del mismo negocio
// pueden compartir el celular sin perder nada.

const OWNER_KEY = "offlineOwner";

// Borra la caché y la cola. La marca de dueño la borra quien llama.
export const clearOfflineData = async (): Promise<void> => {
  const db = await getDB();
  const tx = db.transaction(["products", "syncQueue"], "readwrite");
  await Promise.all([
    tx.objectStore("products").clear(),
    tx.objectStore("syncQueue").clear(),
  ]);
  await tx.done;
};

// Se llama cada vez que se confirma una sesión (AuthContext).
export const claimOfflineData = async (businessId: string): Promise<void> => {
  const owner = localStorage.getItem(OWNER_KEY);

  // Los datos son de otro negocio: se borran antes de mostrar nada.
  // Si no hay marca (celulares que ya usaban la app antes de este
  // cambio), los datos se adoptan: lo más probable es que sean de quien
  // está entrando, y así no se pierde una cola pendiente.
  if (owner !== null && owner !== businessId) {
    await clearOfflineData();
  }

  localStorage.setItem(OWNER_KEY, businessId);
};

// Al cerrar sesión: datos y marca afuera.
export const releaseOfflineData = async (): Promise<void> => {
  await clearOfflineData();
  localStorage.removeItem(OWNER_KEY);
};

// ¿Los datos offline son del negocio con el que hay sesión ahora?
// La sync lo consulta antes de mandar la cola.
export const offlineDataBelongsToCurrentSession = (): boolean => {
  const current = localStorage.getItem("businessId");
  const owner = localStorage.getItem(OWNER_KEY);
  return current !== null && (owner === null || owner === current);
};

// Lo que hay que mostrar cuando no se puede hablar con el servidor.
export const getLocalProducts = async (): Promise<Product[]> => {
  const [cached, queue] = await Promise.all([
    getCachedProducts(),
    getSyncQueue(),
  ]);
  return applyPendingOperations(cached, queue);
};