import { Plus } from "lucide-react";
import styles from "./BottomBar.module.css";

interface BottomBarProps {
  onAdd: () => void;
}

export const BottomBar = ({ onAdd }: BottomBarProps) => {
  return (
    <button className={styles.fab} onClick={onAdd}>
      <Plus size={20} />
      Agregar
    </button>
  );
};