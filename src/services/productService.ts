import {
  cacheProducts,
  updateCachedProduct,
  deleteCachedProduct,
  getSyncQueue,
  getLocalProducts,
  applyPendingOperations,
  applyUpdate,
  enqueueCreate,
  enqueueUpdate,
  enqueueDelete,
  createOptimisticProduct,
  newOfflineId,
  isOfflineId,
} from "./offlineProductService.js";
import { apiFetch } from "../utils/http.js";
import { API_URL } from "../config.js";

export interface Product {
  id: string;
  name: string;
  price: number;
  // El servidor manda null cuando el producto no tiene precio unitario.
  unitPrice?: number | null;
  businessId: string;
  createdAt: string;
  updatedAt: string;
  historyCount: number;
}

export interface CreateProductData {
  name: string;
  price: number;
  unitPrice?: number;
}

export interface UpdateProductData {
  price: number;
  // number = nuevo precio unitario, null = sacárselo, undefined = no tocarlo.
  unitPrice?: number | null;
}

export interface PriceHistoryEntry {
  id: string;
  price: number;
  productId: string;
  createdAt: string;
}

const PRODUCTS_URL = `${API_URL}/api/products`;

// ─── Errores ──────────────────────────────────────────────────────────

// No se pudo hablar con el servidor: sin conexión, Wi-Fi sin internet,
// servidor caído. La operación se puede guardar y reintentar después.
export class NetworkError extends Error {
  constructor() {
    super("Sin conexión con el servidor");
    this.name = "NetworkError";
  }
}

// El servidor respondió, pero con un error. status dice cuál.
export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

// Texto para mostrarle al usuario a partir de un error de este servicio.
// HttpError trae el mensaje del backend ("El precio debe ser mayor a
// cero", "Tu rol no tiene permiso..."); para cualquier otro, el genérico.
export const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof HttpError ? error.message : fallback;

const request = async (
  url: string,
  fallbackMessage: string,
  options?: RequestInit,
): Promise<Response> => {
  // Atajo: si el navegador ya sabe que no hay red, ni lo intentamos.
  if (!navigator.onLine) throw new NetworkError();

  let res: Response;
  try {
    res = await apiFetch(url, options);
  } catch {
    // fetch solo tira cuando no llega a obtener respuesta.
    throw new NetworkError();
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new HttpError(res.status, body?.error ?? fallbackMessage);
  }

  return res;
};

const sendJson = (method: "POST" | "PUT", data: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

// ─── API: siempre va a la red, nunca encola ───────────────────────────
//
// La usa syncService. Si la sync usara las funciones de abajo, un corte
// a mitad de camino volvería a encolar lo que se está sincronizando.

export const productApi = {
  getAll: async (): Promise<Product[]> => {
    const res = await request(PRODUCTS_URL, "Error al obtener productos");
    return res.json();
  },

  create: async (data: CreateProductData): Promise<Product> => {
    const res = await request(
      PRODUCTS_URL,
      "Error al crear producto",
      sendJson("POST", data),
    );
    const created = await res.json();
    return { ...created, historyCount: 0 };
  },

  update: async (id: string, data: UpdateProductData): Promise<Product> => {
    const res = await request(
      `${PRODUCTS_URL}/${id}`,
      "Error al actualizar producto",
      sendJson("PUT", data),
    );
    return res.json();
  },

  remove: async (id: string): Promise<void> => {
    await request(`${PRODUCTS_URL}/${id}`, "Error al eliminar producto", {
      method: "DELETE",
    });
  },

  getHistory: async (id: string): Promise<PriceHistoryEntry[]> => {
    const res = await request(
      `${PRODUCTS_URL}/${id}/history`,
      "Error al obtener el historial",
    );
    return res.json();
  },
};

// ─── Funciones que usa la app ─────────────────────────────────────────
//
// Intentan el servidor. Si falla la RED, trabajan con la caché y la
// cola. Si el servidor responde con un error, ese error sube tal cual:
// encolarlo no sirve, porque va a volver a fallar.

export const getProducts = async (): Promise<Product[]> => {
  try {
    const products = await productApi.getAll();
    await cacheProducts(products);
    // Si quedó algo sin sincronizar, que no desaparezca de la pantalla.
    return applyPendingOperations(products, await getSyncQueue());
  } catch (error) {
    if (error instanceof NetworkError) return getLocalProducts();
    throw error;
  }
};

export const createProduct = async (
  data: CreateProductData,
): Promise<Product> => {
  try {
    const created = await productApi.create(data);
    await updateCachedProduct(created);
    return created;
  } catch (error) {
    if (!(error instanceof NetworkError)) throw error;
    const tempId = newOfflineId();
    await enqueueCreate(tempId, data);
    const businessId = localStorage.getItem("businessId") ?? "";
    return createOptimisticProduct(data, businessId, tempId);
  }
};

const updateOffline = async (
  id: string,
  data: UpdateProductData,
): Promise<Product> => {
  const existing = (await getLocalProducts()).find((p) => p.id === id);
  if (!existing) throw new Error("Producto no encontrado en caché");
  await enqueueUpdate(id, data);
  return applyUpdate(existing, data);
};

export const updateProduct = async (
  id: string,
  data: UpdateProductData,
): Promise<Product> => {
  // Todavía no existe en el servidor: se corrige su create pendiente.
  if (isOfflineId(id)) return updateOffline(id, data);

  try {
    const updated = await productApi.update(id, data);
    await updateCachedProduct(updated);
    return updated;
  } catch (error) {
    if (error instanceof NetworkError) return updateOffline(id, data);
    throw error;
  }
};

export const deleteProduct = async (id: string): Promise<void> => {
  if (isOfflineId(id)) return enqueueDelete(id);

  try {
    await productApi.remove(id);
    await deleteCachedProduct(id);
  } catch (error) {
    if (error instanceof NetworkError) return enqueueDelete(id);
    throw error;
  }
};

export const getProductHistory = async (
  id: string,
): Promise<PriceHistoryEntry[]> => {
  // Un producto que el servidor todavía no conoce no tiene historial.
  if (isOfflineId(id)) return [];
  return productApi.getHistory(id);
};