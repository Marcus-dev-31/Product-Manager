import { useRegisterSW } from "virtual:pwa-register/react";
import { RefreshCw, X } from "lucide-react";
import styles from "./UpdateBanner.module.css";

// Cada cuánto preguntarle al servidor si hay una versión nueva
const CHECK_INTERVAL_MS = 60 * 60 * 1000; // 1 hora

export const UpdateBanner = () => {
    const {
        needRefresh: [needRefresh, setNeedRefresh],
        updateServiceWorker,
    } = useRegisterSW({
        onRegisteredSW(_swUrl, registration) {
            if (!registration) return;

            const checkForUpdate = () => {
                // Sin conexión no hay nada que buscar
                if (!navigator.onLine) return;
                registration.update();
            };

            // Mientras la app está abierta, revisa cada hora
            setInterval(checkForUpdate, CHECK_INTERVAL_MS);

            // Y cada vez que vuelve a primer plano (clave en iPhone)
            document.addEventListener("visibilitychange", () => {
                if (document.visibilityState === "visible") checkForUpdate();
            });
        },
    });

    if (!needRefresh) return null;

    return (
        <div className={styles.banner} role="status">
            <RefreshCw size={16} className={styles.icon} aria-hidden />
            <span className={styles.text}>Hay una versión nueva</span>
            <button className={styles.update} onClick={() => updateServiceWorker()}>
                Actualizar
            </button>
            <button
                className={styles.dismiss}
                onClick={() => setNeedRefresh(false)}
                aria-label="Ahora no"
            >
                <X size={16} />
            </button>
        </div>
    );
};