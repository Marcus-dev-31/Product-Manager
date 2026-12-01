import styles from "./SectionLabel.module.css";

interface SectionLabelProps {
  title: string;
  count: number;
}

export const SectionLabel = ({ title, count }: SectionLabelProps) => {
  return (
    <div className={styles.label}>
      <span className={styles.title}>{title}</span>
      <span className={styles.count}>{count}</span>
    </div>
  );
};