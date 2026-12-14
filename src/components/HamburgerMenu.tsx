import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Settings,
  LogOut,
  X,
  Menu,
  Users,
  ArrowLeftRight,
  MessageSquare,
} from "lucide-react";
import { API_URL } from "../config.js";
import { useAuth } from "../context/AuthContext.js";
import styles from "./HamburgerMenu.module.css";

export function HamburgerMenu() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const handleLogout = async () => {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // si falla el request igual lo deslogueo en el frontend
    }
    localStorage.removeItem("businessName");
    localStorage.removeItem("role");
    localStorage.removeItem("businessId");
    window.location.href = "/login";
  };

  const handleSettings = () => {
    setOpen(false);
    navigate("/settings");
  };

  const handleTeam = () => {
    setOpen(false);
    navigate("/team");
  };

  const handleImportExport = () => {
    setOpen(false);
    navigate("/import-export");
  };

  const handleContact = () => {
    setOpen(false);
    navigate("/contact");
  };

  const handleClose = () => {
    setClosing(true);
  };

  const handleAnimationEnd = (e: React.AnimationEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (!closing) return;
    setOpen(false);
    setClosing(false);
  };

  return (
    <>
      <button className={styles.trigger} onClick={() => setOpen(true)}>
        <Menu size={20} />
      </button>

      {open && (
        <div
          className={
            closing
              ? `${styles.overlay} ${styles.overlayClosing}`
              : styles.overlay
          }
          onAnimationEnd={handleAnimationEnd}
        >
          <button className={styles.close} onClick={handleClose}>
            <X size={24} />
          </button>

          <nav className={styles.nav}>
            {/* Equipo y Configuración son solo para el ADMIN */}
            {isAdmin && (
              <>
                <button className={styles.item} onClick={handleTeam}>
                  <Users size={20} />
                  <span>Equipo</span>
                </button>
                <button className={styles.item} onClick={handleSettings}>
                  <Settings size={20} />
                  <span>Configuración</span>
                </button>
              </>
            )}
            <button
              className={`${styles.item} ${styles.itemDanger}`}
              onClick={handleLogout}
            >
              <LogOut size={20} />
              <span>Cerrar sesión</span>
            </button>
            <button className={styles.item} onClick={handleImportExport}>
              <ArrowLeftRight size={20} />
              <span>Importar / Exportar</span>
            </button>
            <button className={styles.item} onClick={handleContact}>
              <MessageSquare size={20} />
              <span>Contacto</span>
            </button>
          </nav>
        </div>
      )}
    </>
  );
}