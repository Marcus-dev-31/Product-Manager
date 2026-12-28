import { useState } from "react";
import { Pencil, Trash2, Calendar, Clock, X } from "lucide-react";
import type { Product } from "../services/productService.js";
import { relativeDate } from "../utils/date.js";
import { formatARS } from "../utils/format.js";
import { Button } from "./Button.js";
import { ModalHandle } from "./ModalHandle.js";
import { PriceHistoryChart } from "./PriceHistoryChart.js";
import type { ActionResult } from "../hooks/useProducts.js";
import styles from "./ProductDetailModal.module.css";

interface ProductDetailModalProps {
  onClose: () => void;
  product: Product;
  // Las dos devuelven si salió bien; si no, el mensaje se muestra acá.
  onDelete: (id: string) => Promise<ActionResult>;
  onEdit: (newPrice: string, newUnitPrice: string) => Promise<ActionResult>;
  // false para el VIEWER: ve el producto y su historial, sin botones.
  canEdit: boolean;
}

export const ProductDetailModal = ({
  onClose,
  product,
  onDelete,
  onEdit,
  canEdit,
}: ProductDetailModalProps) => {
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [newPrice, setNewPrice] = useState<string>("");
  const [newUnitPrice, setNewUnitPrice] = useState<string>("");
  const [isDelete, setIsDelete] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  // true mientras se espera al servidor (guardar o eliminar).
  const [saving, setSaving] = useState<boolean>(false);

  // Al entrar a editar, los campos arrancan con los valores actuales.
  // Así se corrige el número en vez de escribirlo entero, y un precio
  // unitario vacío significa "sacarlo" (no "no lo toqué").
  const handleStartEdit = () => {
    setNewPrice(String(product.price));
    setNewUnitPrice(product.unitPrice != null ? String(product.unitPrice) : "");
    setError("");
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setError("");
  };

  const handleConfirmEdit = async () => {
    // Enter también llama acá: este return frena el segundo intento.
    if (saving) return;
    setSaving(true);
    setError("");
    const result = await onEdit(newPrice, newUnitPrice);
    // Si falló, seguimos editando con lo que escribió, para corregirlo.
    if (result.ok) setIsEditing(false);
    else setError(result.message);
    setSaving(false);
  };

  const handleConfirmDelete = async () => {
    if (saving) return;
    setSaving(true);
    setError("");
    const result = await onDelete(product.id);
    // Si salió bien, HomePage cierra el modal.
    if (!result.ok) {
      setIsDelete(false);
      setError(result.message);
    }
    setSaving(false);
  };

  return (
    <>
      <div className={styles.hero}>
        <ModalHandle />
        <div className={styles.blob} aria-hidden />
        <div className={styles.heroRow}>
          <div>
            <span className={styles.eyebrow}>
              {isEditing ? "Editando" : "Producto"}
            </span>
            <h2>{product.name}</h2>
          </div>
          <button className={styles.close} onClick={onClose}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div className={styles.body}>
        {!isEditing ? (
          <>
            <div className={styles.priceRow}>
              <span className={styles.priceLabel}>Precio</span>
              <span className={styles.priceValue}>
                {formatARS(product.price)}
              </span>
            </div>

            {product.unitPrice && (
              <div className={styles.unitRow}>
                <span className={styles.unitLabel}>Precio Unitario</span>
                <span className={styles.unitValue}>
                  {formatARS(product.unitPrice)}
                </span>
              </div>
            )}

            <div className={styles.dates}>
              <span className={styles.dateItem}>
                <Calendar size={13} /> creado {relativeDate(product.createdAt)}
              </span>
              <span className={styles.dateItem}>
                <Clock size={13} /> editado {relativeDate(product.updatedAt)}
              </span>
            </div>

            <PriceHistoryChart
              productId={product.id}
              currentPrice={product.price}
              currentDate={product.updatedAt}
              historyCount={product.historyCount}
            />
          </>
        ) : (
          <div className={styles.editFields}>
            <div className="form-group">
              <label>Precio</label>
              <div className="input-prefix">
                <span>$</span>
                <input
                  type="number"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleConfirmEdit();
                  }}
                />
              </div>
            </div>

            {/* Siempre visible: se puede agregar, cambiar o dejar vacío para sacarlo */}
            <div className="form-group">
              <label>Precio Unitario</label>
              <div className="input-prefix">
                <span>$</span>
                <input
                  type="number"
                  placeholder="Sin precio unitario"
                  value={newUnitPrice}
                  onChange={(e) => setNewUnitPrice(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleConfirmEdit();
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {isDelete && (
        <div className={styles.deleteWarning}>¿Eliminar este producto?</div>
      )}

      {error && <div className={styles.deleteWarning}>{error}</div>}

      {canEdit && (
        <div className={styles.footer}>
          {isEditing ? (
            <>
              <Button
                variant="confirm"
                onClick={handleConfirmEdit}
                disabled={saving}
              >
                <Pencil size={15} /> {saving ? "Guardando..." : "Guardar"}
              </Button>
              <Button
                variant="cancel"
                onClick={handleCancelEdit}
                disabled={saving}
              >
                Cancelar
              </Button>
            </>
          ) : isDelete ? (
            <>
              <Button
                variant="confirm"
                onClick={handleConfirmDelete}
                disabled={saving}
              >
                {saving ? "Eliminando..." : "Sí, eliminar"}
              </Button>
              <Button
                variant="cancel"
                onClick={() => setIsDelete(false)}
                disabled={saving}
              >
                No
              </Button>
            </>
          ) : (
            <>
              <Button variant="cancel" onClick={() => setIsDelete(true)}>
                <Trash2 size={15} /> Eliminar
              </Button>
              <Button variant="confirm" onClick={handleStartEdit}>
                <Pencil size={15} /> Editar precio
              </Button>
            </>
          )}
        </div>
      )}
    </>
  );
};