import type { ReactNode } from "react";
import styles from "./Button.module.css";

type ButtonVariant = "confirm" | "cancel" | "neutral";

interface ButtonProps {
  variant: ButtonVariant;
  onClick?: () => void;
  children: ReactNode;
}

export const Button = ({ variant, onClick, children }: ButtonProps) => {
  return (
    <button className={styles[variant]} onClick={onClick}>
      {children}
    </button>
  );
};