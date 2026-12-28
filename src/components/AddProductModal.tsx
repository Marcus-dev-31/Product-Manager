import { useState, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "./Button.js";
import { ModalHandle } from "./ModalHandle.js";
import type { ActionResult } from "../hooks/useProducts.js";
import styles from "./AddProductModal.module.css";

interface AddProductModalProps {
  onClose: () => void;
  // Devuelve si salió bien; si no, el mensaje se muestra acá.
  onAdd: (
    name: string,
    price: string,
    unitPrice: string,
  ) => Promise<ActionResult>;
}

export const AddProductModal = ({ onClose, onAdd }: AddProductModalProps) => {
  const [productName, setProductName] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [unitPrice, setUnitPrice] = useState<string>("");
  const [error, setError] = useState<string>("");
  // true mientras se espera al servidor.
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async () => {
    // El botón se deshabilita, pero Enter también llama acá: este return
    // es lo que frena el segundo toque de verdad.
    if (submitting) return;
    setSubmitting(true);
    setError("");
    const result = await onAdd(productName, price, unitPrice);
    // Si salió bien, HomePage cierra el modal; acá solo falta el error.
    if (!result.ok) setError(result.message);
    setSubmitting(false);
  };

  const priceRef = useRef<HTMLInputElement>(null);
  const unitPriceRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <ModalHandle />

      <div className={styles.header}>
        <h2>Agregar Producto</h2>
        <button className={styles.close} onClick={onClose}>
          <X size={18} />
        </button>
      </div>

      <div className={styles.body}>
        <div className="form-group">
          <label>Nombre del producto</label>
          <input
            type="text"
            autoFocus
            placeholder="Ingrese el nombre..."
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            className="input-field"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                priceRef.current?.focus();
              }
            }}
          />
        </div>

        <div className="form-group">
          <label>Precio</label>
          <div className="input-prefix">
            <span>$</span>
            <input
              ref={priceRef}
              type="number"
              placeholder="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  unitPriceRef.current?.focus();
                }
              }}
            />
          </div>
        </div>

        <div className="form-group">
          <label>Precio Unitario</label>
          <div className="input-prefix">
            <span>$</span>
            <input
              ref={unitPriceRef}
              type="number"
              placeholder="0"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSubmit();
              }}
            />
          </div>
        </div>

        {error && <p className="error-message">{error}</p>}
      </div>

      <div className={styles.footer}>
        <Button variant="neutral" onClick={onClose}>
          Cerrar
        </Button>
        <Button variant="confirm" onClick={handleSubmit} disabled={submitting}>
          {submitting ? "Agregando..." : "Confirmar"}
        </Button>
      </div>
    </>
  );
};