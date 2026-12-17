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
import { syncWithServer } from "../services/syncService.js";
import {
  getSyncQueue,
  releaseOfflineData,
} from "../services/offlineProductService.js";
import { Button } from "./Button.js";
import styles from "./HamburgerMenu.module.css";

export function HamburgerMenu() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  // Cambios sin sincronizar al intentar cerrar sesión. Si es mayor a 0,
  // en vez del botón se muestra el paso de confirmación.
  const [pendingCount, setPendingCount] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);

  // Cierra la sesión de verdad: servidor, IndexedDB y localStorage.
  const logout = async () => {
    setLoggingOut(true);
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // si falla el request igual lo deslogueo en el frontend
    }
    // Que el próximo que entre en este celular no vea estos datos.
    await releaseOfflineData().catch((err) =>
      console.error("Error borrando los datos offline:", err),
    );
    localStorage.removeItem("businessName");
    localStorage.removeItem("role");
    localStorage.removeItem("businessId");
    window.location.href = "/login";
  };

  // Lo que pasa al tocar "Cerrar sesión".
  const handleLogout = async () => {
    setLoggingOut(true);
    // 1. Si hay conexión, se manda lo pendiente antes de borrar nada.
    await syncWithServer().catch(() => { });
    // 2. ¿Quedó algo sin mandar? (por ejemplo, porque no hay internet)
    const pending = (await getSyncQueue()).length;
    if (pending > 0) {
      setPendingCount(pending);
      setLoggingOut(false);
      return;
    }
    // 3. Todo sincronizado: se cierra directo, como antes.
    await logout();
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
            {pendingCount > 0 ? (
              <div className={styles.confirmBox}>
                <p className={styles.confirmText}>
                  {pendingCount === 1
                    ? "Tenés 1 cambio sin sincronizar."
                    : `Tenés ${pendingCount} cambios sin sincronizar.`}{" "}
                  Si cerrás sesión se pierden.
                </p>
                <div className={styles.confirmActions}>
                  <Button variant="confirm" onClick={logout}>
                    {loggingOut ? "Cerrando..." : "Cerrar igual"}
                  </Button>
                  <Button variant="cancel" onClick={() => setPendingCount(0)}>
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : (
              <button
                className={`${styles.item} ${styles.itemDanger}`}
                onClick={handleLogout}
                disabled={loggingOut}
              >
                <LogOut size={20} />
                <span>
                  {loggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
                </span>
              </button>
            )}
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