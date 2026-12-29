import { WifiOff } from "lucide-react";
import { useAuth } from "../context/AuthContext.js";
import { useOnlineStatus } from "../hooks/useOnlineStatus.js";
import styles from "./OfflineBanner.module.css";

export const OfflineBanner = () => {
    const online = useOnlineStatus();
    const { isOffline, isAuthenticated, canEdit } = useAuth();

    // Sin red (navigator) o con red pero sin respuesta del servidor (isOffline).
    if (online && !isOffline) return null;

    // El texto depende de qué puede hacer la persona en ese momento.
    const message = !isAuthenticated
        ? "Sin conexión. Conectate a internet para iniciar sesión."
        : canEdit
            ? "Sin conexión. Los cambios se guardan y se sincronizan al volver internet."
            : "Sin conexión. Estás viendo los últimos precios guardados.";

    return (
        <div className={styles.banner} role="status">
            <WifiOff size={16} className={styles.icon} aria-hidden />
            <span>{message}</span>
        </div>
    );
};