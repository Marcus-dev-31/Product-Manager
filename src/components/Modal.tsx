import { useState, useEffect } from "react";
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

  useEffect(() => {
  const vv = window.visualViewport;
  if (!vv) return;

  const update = () => {
    const root = document.documentElement.style;
    root.setProperty("--vv-height", `${vv.height}px`);
    root.setProperty("--vv-top", `${vv.offsetTop}px`);
  };

  update();
  vv.addEventListener("resize", update);
  vv.addEventListener("scroll", update);

  return () => {
    vv.removeEventListener("resize", update);
    vv.removeEventListener("scroll", update);
    const root = document.documentElement.style;
    root.removeProperty("--vv-height");
    root.removeProperty("--vv-top");
  };
}, []);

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