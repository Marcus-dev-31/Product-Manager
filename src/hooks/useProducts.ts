import { useState, useEffect, useCallback } from "react";
import * as productService from "../services/productService.js";
import type { Product } from "../services/productService.js";
import {
    syncWithServer,
    onSyncComplete,
    type SyncResult,
} from "../services/syncService.js";

export const useProducts = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [duplicateError, setDuplicateError] = useState<string>("");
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
        unitPrice?: string,
    ): Promise<boolean> => {
        const clean = name.trim();
        if (!clean) return false;
        if (!price || Number(price) <= 0) return false;

        const exist = products.some(
            (p) => p.name.toLowerCase() === clean.toLowerCase(),
        );
        if (exist) {
            setDuplicateError("Éste producto ya existe");
            return false;
        }

        try {
            const newProduct = await productService.createProduct({
                name: clean,
                price: Number(price),
                unitPrice: unitPrice ? Number(unitPrice) : undefined,
            });
            setProducts((prev) => [...prev, newProduct]);
            return true;
        } catch {
            setError("Error al crear el producto");
            return false;
        }
    };

    const handleEdit = async (
        id: string,
        newPrice: string,
        newUnitPrice?: string,
    ): Promise<void> => {
        try {
            const updated = await productService.updateProduct(id, {
                price: Number(newPrice),
                unitPrice: newUnitPrice ? Number(newUnitPrice) : undefined,
            });
            setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
        } catch {
            setError("Error al actualizar el producto");
        }
    };

    const handleDelete = async (id: string): Promise<void> => {
        try {
            await productService.deleteProduct(id);
            setProducts((prev) => prev.filter((p) => p.id !== id));
        } catch {
            setError("Error al eliminar el producto");
        }
    };

    const clearError = () => setDuplicateError("");
    // useCallback: HomePage lo usa como dependencia de un useEffect.
    const clearSyncResult = useCallback(() => setSyncResult(null), []);

    return {
        products,
        loading,
        error,
        duplicateError,
        syncResult,
        addProduct,
        handleEdit,
        handleDelete,
        clearError,
        clearSyncResult,
    };
};