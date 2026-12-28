import type { ReactNode } from "react";
import styles from "./Button.module.css";

type ButtonVariant = "confirm" | "cancel" | "neutral";

interface ButtonProps {
  variant: ButtonVariant;
  onClick?: () => void;
  // true mientras se espera al servidor: evita el doble toque.
  disabled?: boolean;
  children: ReactNode;
}

export const Button = ({
  variant,
  onClick,
  disabled = false,
  children,
}: ButtonProps) => {
  return (
    // type="button": sin esto, un <button> dentro de un <form> lo envía.
    <button
      type="button"
      className={styles[variant]}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
};