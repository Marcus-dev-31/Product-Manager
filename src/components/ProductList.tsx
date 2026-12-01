import { ChevronRight } from "lucide-react";
import type { Product } from "../services/productService.js";
import { relativeDate } from "../utils/date.js";
import { formatARS } from "../utils/format.js";
import { SectionLabel } from "./SectionLabel.js";
import styles from "./ProductList.module.css";

interface ProductListProps {
  products: Product[];
  onSelect: (product: Product) => void;
}

export const ProductList = ({ products, onSelect }: ProductListProps) => {
  return (
    <>
      <SectionLabel title="Todos los productos" count={products.length} />
      <div className={styles.container}>
        {products.map((p) => (
          <button
            key={p.id}
            className={styles.row}
            onClick={() => onSelect(p)}
          >
            <div className={styles.left}>
              <div className={styles.avatar}>{p.name.charAt(0)}</div>
              <div className={styles.info}>
                <span className={styles.name}>{p.name}</span>
                <span className={styles.date}>
                  {relativeDate(p.updatedAt)}
                </span>
              </div>
            </div>
            <div className={styles.right}>
              <span className={styles.price}>{formatARS(p.price)}</span>
              <ChevronRight size={16} className={styles.chevron} />
            </div>
          </button>
        ))}
      </div>
    </>
  );
};