import { useState, useEffect, useCallback } from "react";
import * as productService from "../services/productService.js";
import type { Product } from "../services/productService.js";
import {
    syncWithServer,
    onSyncComplete,
    type SyncResult,
} from "../services/syncService.js";

// Resultado de agregar, editar o eliminar. La pantalla lo usa para
// decidir si muestra el toast de éxito o el mensaje de error.
export type ActionResult = { ok: true } | { ok: false; message: string };

const OK: ActionResult = { ok: true };
const fail = (message: string): ActionResult => ({ ok: false, message });

// Convierte lo que se escribió en un input de precio.
// "" → null (campo vacío). Cualquier otra cosa → número (o NaN si no lo es).
const parsePrice = (value: string): number | null => {
    const clean = value.trim();
    return clean === "" ? null : Number(clean);
};

// Un precio válido es un número finito mayor a cero.
// El "value is number" le avisa a TypeScript que, si da true, ya no es null.
const isValidPrice = (value: number | null): value is number =>
    value !== null && Number.isFinite(value) && value > 0;

export const useProducts = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    // Solo para el error al CARGAR la lista. Los errores de agregar,
    // editar o eliminar vuelven como ActionResult y se muestran en el modal.
    const [error, setError] = useState<string | null>(null);
    const [syncResult, setSyncResult] = useState<SyncResult | null>(null);

    const loadProducts = useCallback(async () => {
        try {
            const data = await productService.getProducts();
            setProducts(data);
            setError(null);
        } catch {
            setError("Error al cargar los productos");
        } finally {
            setLoading(false);
        }
    }, []);

    // Al abrir: primero se manda lo que quedó pendiente de la última vez,
    // después se pide la lista. Si la sync falla, la lista se carga igual.
    useEffect(() => {
        syncWithServer()
            .catch((err) => console.error("Error sincronizando:", err))
            .finally(loadProducts);
    }, [loadProducts]);

    // Cada vez que termina una sync (al abrir o al volver la conexión),
    // se recarga la lista y se guarda el resultado para el toast.
    useEffect(() => {
        return onSyncComplete((result) => {
            setSyncResult(result);
            loadProducts();
        });
    }, [loadProducts]);

    const addProduct = async (
        name: string,
        price: string,
        unitPrice: string,
    ): Promise<ActionResult> => {
        const clean = name.trim();
        if (!clean) return fail("Ingresá el nombre del producto");

        const parsedPrice = parsePrice(price);
        if (!isValidPrice(parsedPrice)) {
            return fail("Ingresá un precio mayor a cero");
        }

        const parsedUnit = parsePrice(unitPrice);
        if (parsedUnit !== null && !isValidPrice(parsedUnit)) {
            return fail("El precio unitario debe ser mayor a cero");
        }

        const exists = products.some(
            (p) => p.name.toLowerCase() === clean.toLowerCase(),
        );
        if (exists) return fail("Este producto ya existe");

        try {
            const newProduct = await productService.createProduct({
                name: clean,
                price: parsedPrice,
                unitPrice: parsedUnit ?? undefined,
            });
            setProducts((prev) => [...prev, newProduct]);
            return OK;
        } catch (err) {
            return fail(
                productService.errorMessage(err, "No se pudo agregar el producto"),
            );
        }
    };

    // newUnitPrice vacío = el producto queda sin precio unitario.
    // Funciona porque el modal arranca con los valores actuales cargados:
    // si el campo está vacío, es porque el usuario lo borró.
    const handleEdit = async (
        id: string,
        newPrice: string,
        newUnitPrice: string,
    ): Promise<ActionResult> => {
        const parsedPrice = parsePrice(newPrice);
        if (!isValidPrice(parsedPrice)) {
            return fail("Ingresá un precio mayor a cero");
        }

        const parsedUnit = parsePrice(newUnitPrice);
        if (parsedUnit !== null && !isValidPrice(parsedUnit)) {
            return fail("El precio unitario debe ser mayor a cero");
        }

        try {
            const updated = await productService.updateProduct(id, {
                price: parsedPrice,
                unitPrice: parsedUnit, // null = sacarlo
            });
            setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
            return OK;
        } catch (err) {
            return fail(
                productService.errorMessage(err, "No se pudo actualizar el precio"),
            );
        }
    };

    const handleDelete = async (id: string): Promise<ActionResult> => {
        try {
            await productService.deleteProduct(id);
            setProducts((prev) => prev.filter((p) => p.id !== id));
            return OK;
        } catch (err) {
            return fail(
                productService.errorMessage(err, "No se pudo eliminar el producto"),
            );
        }
    };

    // useCallback: HomePage lo usa como dependencia de un useEffect.
    const clearSyncResult = useCallback(() => setSyncResult(null), []);

    return {
        products,
        loading,
        error,
        syncResult,
        addProduct,
        handleEdit,
        handleDelete,
        clearSyncResult,
    };
};