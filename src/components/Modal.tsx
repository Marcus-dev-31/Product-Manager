import { useState } from "react";
import type { AnimationEvent, ReactNode } from "react";

interface ModalProps {
  onClose: () => void;
  children: (requestClose: () => void) => ReactNode;
}

export function Modal({ onClose, children }: ModalProps) {
  const [closing, setClosing] = useState(false);

  const requestClose = () => setClosing(true);

  const handleAnimationEnd = (e: AnimationEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (!closing) return;
    onClose();
  };

  return (
    <div
      className={
        closing ? "modal-overlay modal-overlay--closing" : "modal-overlay"
      }
      onClick={requestClose}
    >
      <div
        className={
          closing ? "modal-container modal-container--closing" : "modal-container"
        }
        onClick={(e) => e.stopPropagation()}
        onAnimationEnd={handleAnimationEnd}
      >
        {children(requestClose)}
      </div>
    </div>
  );
}