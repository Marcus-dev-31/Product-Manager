import { useState, useEffect } from "react";
import { TrendingUp } from "lucide-react";
import { useProducts, type ActionResult } from "../hooks/useProducts.js";
import type { Product } from "../services/productService.js";
import { formatARS } from "../utils/format.js";
import { Modal } from "../components/Modal.js";
import { AddProductModal } from "../components/AddProductModal.js";
import { ProductDetailModal } from "../components/ProductDetailModal.js";
import { SearchBar } from "../components/SearchBar.js";
import { ProductList } from "../components/ProductList.js";
import { RecentProducts } from "../components/RecentProducts.js";
import { Toast } from "../components/Toast.js";
import { BottomBar } from "../components/BottomBar.js";
import { HamburgerMenu } from "../components/HamburgerMenu.js";
import { useAuth } from "../context/AuthContext.js";
import { onSyncComplete, type SyncResult } from "../services/syncService.js";
import styles from "./HomePage.module.css";

// Texto del toast con el resultado de una sincronización offline.
const syncMessage = (result: SyncResult): string => {
    const parts: string[] = [];
    if (result.synced > 0) {
        parts.push(
            result.synced === 1
                ? "Se sincronizó 1 cambio"
                : `Se sincronizaron ${result.synced} cambios`,
        );
    }
    if (result.failed.length > 0) {
        const names = result.failed.map((n) => `«${n}»`).join(", ");
        parts.push(`No se pudo guardar el cambio de ${names}`);
    }
    return parts.join(". ");
};

export function HomePage() {
    const {
        products,
        loading,
        error,
        addProduct,
        handleEdit,
        handleDelete,
    } = useProducts();
    const { canEdit } = useAuth();

    const [query, setQuery] = useState<string>("");
    const [isAddOpen, setIsAddOpen] = useState<boolean>(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [toast, setToast] = useState<string>("");

    const selectedProduct = products.find((p) => p.id === selectedId) ?? null;
    const handleSelect = (product: Product) => setSelectedId(product.id);

    const lastEdit =
        products.length > 0
            ? [...products].sort(
                (a, b) =>
                    new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
            )[0]
            : null;

    const handleAdd = () => setIsAddOpen(true);

    // Cada handler devuelve el resultado al modal: si salió mal, el modal
    // muestra el mensaje y queda abierto para corregir. El toast de éxito
    // aparece solo cuando de verdad salió bien.
    const handleAddProduct = async (
        name: string,
        price: string,
        unitPrice: string,
    ): Promise<ActionResult> => {
        const result = await addProduct(name, price, unitPrice);
        if (result.ok) {
            closeModal();
            showToast("Producto agregado");
        }
        return result;
    };

    const handleEditProduct = async (
        newPrice: string,
        newUnitPrice: string,
    ): Promise<ActionResult> => {
        if (!selectedProduct) return { ok: false, message: "Producto no encontrado" };
        const result = await handleEdit(selectedProduct.id, newPrice, newUnitPrice);
        if (result.ok) showToast("Precio actualizado");
        return result;
    };

    const handleDeleteProduct = async (id: string): Promise<ActionResult> => {
        const result = await handleDelete(id);
        if (result.ok) {
            closeDetailModal();
            showToast("Producto eliminado");
        }
        return result;
    };

    const closeModal = () => setIsAddOpen(false);

    const closeDetailModal = () => setSelectedId(null);
    const showToast = (message: string) => setToast(message);

    // Cuando termina una sincronización offline, se muestra el toast.
    // El setToast va adentro del callback de la suscripción, no en el
    // cuerpo del efecto: así React no hace un render de más.
    useEffect(() => {
        return onSyncComplete((result) => setToast(syncMessage(result)));
    }, []);

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(""), 3000);
        return () => clearTimeout(timer);
    }, [toast]);

    const filteredProducts = products.filter((p) => {
        if (query === "") return false;
        return p.name.toLowerCase().includes(query.toLowerCase());
    });

    return (
        <div className={styles.page}>
            {loading && <div className={styles.loading}>Cargando productos...</div>}
            {error && <div className={styles.error}>{error}</div>}

            <header className={styles.hero}>
                <div className={styles.blob} aria-hidden />
                <div className={styles.row}>
                    <div>
                        <div className={styles.eyebrowRow}>
                            <span className={styles.eyebrow}>
                                {localStorage.getItem("businessName") ?? "Mi Negocio"}
                            </span>
                        </div>
                        <h1>Precify</h1>
                    </div>
                    <div className={styles.actions}>
                        <div className={styles.counter}>
                            <span className={styles.counterNum}>{products.length}</span>
                            <span className={styles.counterLabel}>Items</span>
                        </div>
                        <HamburgerMenu />
                    </div>
                </div>
                {lastEdit && (
                    <div className={styles.trend}>
                        <TrendingUp size={13} />
                        <span className={styles.trendName}>
                            Último cambio: {lastEdit.name}
                        </span>
                        <span className={styles.trendPrice}>
                            {formatARS(lastEdit.price)}
                        </span>
                    </div>
                )}
            </header>

            <main>
                <div className={styles.searchSticky}>
                    <SearchBar
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onClear={() => setQuery("")}
                    />
                </div>

                {!query && products.length === 0 && !loading && (
                    <p className={styles.hint}>
                        {canEdit
                            ? "No tenés productos aún. ¡Agregá el primero!"
                            : "Todavía no hay productos cargados."}
                    </p>
                )}

                {!query && products.length >= 5 && (
                    <RecentProducts products={products} onSelect={handleSelect} />
                )}

                {!query && products.length > 0 && (
                    <ProductList products={products} onSelect={handleSelect} />
                )}

                {query && filteredProducts.length > 0 && (
                    <ProductList products={filteredProducts} onSelect={handleSelect} />
                )}

                {query && filteredProducts.length === 0 && (
                    <p className={styles.hint}>No se encontraron productos</p>
                )}
            </main>

            {canEdit && <BottomBar onAdd={handleAdd} />}

            {isAddOpen && (
                <Modal onClose={closeModal}>
                    {(requestClose) => (
                        <AddProductModal
                            onClose={requestClose}
                            onAdd={handleAddProduct}
                        />
                    )}
                </Modal>
            )}

            {selectedProduct && (
                <Modal onClose={closeDetailModal}>
                    {(requestClose) => (
                        <ProductDetailModal
                            onClose={requestClose}
                            onEdit={handleEditProduct}
                            canEdit={canEdit}
                            product={selectedProduct}
                            onDelete={handleDeleteProduct}
                        />
                    )}
                </Modal>
            )}
            <Toast message={toast} />
        </div>
    );
}