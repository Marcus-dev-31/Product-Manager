import { Search, X } from "lucide-react";
import type { ChangeEvent } from "react";
import styles from "./SearchBar.module.css";

interface SearchBarProps {
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
}

export const SearchBar = ({ value, onChange, onClear }: SearchBarProps) => {
  return (
    <div className={styles.bar}>
      <span className={styles.icon}>
        <Search size={18} />
      </span>
      <input
        type="search"
        placeholder="Buscar producto..."
        value={value}
        onChange={onChange}
      />
      {value && (
        <button className={styles.clearBtn} onClick={onClear}>
          <X size={14} />
        </button>
      )}
    </div>
  );
};