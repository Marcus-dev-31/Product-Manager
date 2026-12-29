import { useSyncExternalStore } from "react";

// navigator.onLine dice si el dispositivo está conectado a una red.
// Ojo: con Wi-Fi sin internet da true. Por eso OfflineBanner también mira
// isOffline de AuthContext, que se prende cuando el servidor no responde.

const subscribe = (onChange: () => void) => {
    window.addEventListener("online", onChange);
    window.addEventListener("offline", onChange);
    return () => {
        window.removeEventListener("online", onChange);
        window.removeEventListener("offline", onChange);
    };
};

const getSnapshot = () => navigator.onLine;

// useSyncExternalStore es la forma de React de leer algo que vive afuera
// de React (acá, el navegador) y re-renderizar cuando cambia.
export const useOnlineStatus = (): boolean =>
    useSyncExternalStore(subscribe, getSnapshot);