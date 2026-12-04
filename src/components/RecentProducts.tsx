import { useRef } from "react";
import type { Product } from "../services/productService.js";
import { relativeDate } from "../utils/date.js";
import { formatARS } from "../utils/format.js";
import { SectionLabel } from "./SectionLabel.js";
import styles from "./RecentProducts.module.css";

interface RecentProductsProps {
  products: Product[];
  onSelect: (product: Product) => void;
}

export const RecentProducts = ({ products, onSelect }: RecentProductsProps) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef<boolean>(false);
  const startX = useRef<number>(0);
  const scrollLeft = useRef<number>(0);

  const onMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    startX.current = e.pageX - (rowRef.current?.offsetLeft ?? 0);
    scrollLeft.current = rowRef.current?.scrollLeft ?? 0;
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    e.preventDefault();
    const x = e.pageX - (rowRef.current?.offsetLeft ?? 0);
    const walk = x - startX.current;
    if (rowRef.current) rowRef.current.scrollLeft = scrollLeft.current - walk;
  };

  const onMouseUp = () => {
    isDragging.current = false;
  };

  const recentProducts = [...products]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    )
    .slice(0, 5);

  return (
    <>
      <SectionLabel title="Editados recién" count={recentProducts.length} />
      <div
        ref={rowRef}
        className={styles.row}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        {recentProducts.map((p, index) => (
          <button
            key={p.id}
            className={`${styles.chip} ${index === 0 ? styles.newest : ""}`}
            onClick={() => onSelect(p)}
          >
            <span className={styles.time}>{relativeDate(p.updatedAt)}</span>
            <span className={styles.name}>{p.name}</span>
            <span className={styles.price}>{formatARS(p.price)}</span>
          </button>
        ))}
      </div>
    </>
  );
};