import { useState } from "react";
import { Pencil, Trash2, Calendar, Clock, X } from "lucide-react";
import type { Product } from "../services/productService.js";
import { relativeDate } from "../utils/date.js";
import { formatARS } from "../utils/format.js";
import { Button } from "./Button.js";
import { ModalHandle } from "./ModalHandle.js";
import { PriceHistoryChart } from "./PriceHistoryChart.js";
import styles from "./ProductDetailModal.module.css";

interface ProductDetailModalProps {
  onClose: () => void;
  product: Product;
  onDelete: (id: string) => void;
  onEdit: (newPrice: string, newUnitPrice: string) => void;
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

  const handleCancelEdit = () => {
    setIsEditing(false);
    setNewPrice("");
    setNewUnitPrice("");
  };

  const handleConfirmEdit = () => {
    onEdit(newPrice, newUnitPrice);
    setNewPrice("");
    setNewUnitPrice("");
    setIsEditing(false);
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
          <>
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

            {product.unitPrice && (
              <div className="form-group">
                <label>Precio Unitario</label>
                <div className="input-prefix">
                  <span>$</span>
                  <input
                    type="number"
                    value={newUnitPrice}
                    onChange={(e) => setNewUnitPrice(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleConfirmEdit();
                    }}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {isDelete && (
        <div className={styles.deleteWarning}>¿Eliminar este producto?</div>
      )}

      {canEdit && (
        <div className={styles.footer}>
          {isEditing ? (
            <>
              <Button variant="confirm" onClick={handleConfirmEdit}>
                <Pencil size={15} /> Guardar
              </Button>
              <Button variant="cancel" onClick={handleCancelEdit}>
                Cancelar
              </Button>
            </>
          ) : isDelete ? (
            <>
              <Button variant="confirm" onClick={() => onDelete(product.id)}>
                Sí, eliminar
              </Button>
              <Button variant="cancel" onClick={() => setIsDelete(false)}>
                No
              </Button>
            </>
          ) : (
            <>
              <Button variant="cancel" onClick={() => setIsDelete(true)}>
                <Trash2 size={15} /> Eliminar
              </Button>
              <Button variant="confirm" onClick={() => setIsEditing(true)}>
                <Pencil size={15} /> Editar precio
              </Button>
            </>
          )}
        </div>
      )}
    </>
  );
};