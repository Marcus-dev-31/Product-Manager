import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { API_URL } from "../config.js";
import { claimOfflineData } from "../services/offlineProductService.js";
import { syncWithServer } from "../services/syncService.js";

// Los mismos valores que el enum Role del backend.
export type Role = "ADMIN" | "EDITOR" | "VIEWER";

interface AuthState {
  isAuthenticated: boolean;
  role: Role | null;
  // Derivados del rol, para no repetir la comparación en cada pantalla.
  isAdmin: boolean; // Equipo y Configuración
  canEdit: boolean; // crear, editar, borrar e importar productos
  // true si la sesión se tomó de la última guardada porque el servidor
  // no respondió (sin internet o caído). Se apaga al volver a confirmarla.
  isOffline: boolean;
  businessName: string | null;
  businessId: string | null;
  loading: boolean;
  refetch: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const [businessName, setBusinessName] = useState<string | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  // Sin respuesta del servidor: se usa la última sesión confirmada, que
  // queda guardada en localStorage cada vez que /me responde bien (y se
  // borra al cerrar sesión o al recibir un 401). Si no hay ninguna, al login.
  // useCallback (acá y en checkSession): los efectos de abajo las usan como
  // dependencia, y así son siempre la misma función entre renders.
  const restoreSavedSession = useCallback(() => {
    const savedRole = localStorage.getItem("role");
    const savedBusinessId = localStorage.getItem("businessId");
    const validRole =
      savedRole === "ADMIN" || savedRole === "EDITOR" || savedRole === "VIEWER";

    if (validRole && savedBusinessId) {
      setIsAuthenticated(true);
      setRole(savedRole);
      setBusinessId(savedBusinessId);
      setBusinessName(localStorage.getItem("businessName"));
      setIsOffline(true);
    } else {
      setIsAuthenticated(false);
    }
  }, []);

  const checkSession = useCallback(async () => {
    // Sin red ni lo intentamos: directo a la sesión guardada.
    if (!navigator.onLine) {
      restoreSavedSession();
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/auth/me`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        // Antes de marcar la sesión como válida (y que se muestre la
        // lista), nos aseguramos de que los datos offline sean de este
        // negocio. Si falla IndexedDB, la sesión sigue igual.
        await claimOfflineData(data.businessId).catch((err) =>
          console.error("Error revisando los datos offline:", err),
        );
        setIsAuthenticated(true);
        setRole(data.role);
        setBusinessName(data.businessName);
        setBusinessId(data.businessId);
        localStorage.setItem("businessName", data.businessName);
        localStorage.setItem("role", data.role);
        localStorage.setItem("businessId", data.businessId);
        setIsOffline(false);
      } else if (res.status === 401) {
        // El servidor dijo que la sesión no vale: al login, y se borra la
        // sesión guardada para no restaurarla después sin conexión.
        // IndexedDB no se toca (ver el comentario del 401 en http.ts).
        localStorage.removeItem("businessName");
        localStorage.removeItem("role");
        localStorage.removeItem("businessId");
        setIsAuthenticated(false);
        setIsOffline(false);
      } else {
        // 5xx: el servidor está con problemas. Es como no tener red.
        restoreSavedSession();
      }
    } catch {
      // fetch tira solo cuando no hubo respuesta: sin red.
      restoreSavedSession();
    } finally {
      setLoading(false);
    }
  }, [restoreSavedSession]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // En modo offline, se vuelve a confirmar la sesión apenas hay chance:
  // al volver la red o al volver a la app (con Wi-Fi sin internet, el
  // evento "online" nunca llega).
  useEffect(() => {
    if (!isOffline) return;

    // Si la sesión se confirma, de paso se manda lo pendiente: con Wi-Fi
    // sin internet tampoco llega el "online" que dispara la sync.
    const recheck = () => {
      if (document.visibilityState !== "visible") return;
      checkSession().then(() =>
        syncWithServer().catch((err) =>
          console.error("Error sincronizando:", err),
        ),
      );
    };
    window.addEventListener("online", recheck);
    document.addEventListener("visibilitychange", recheck);
    return () => {
      window.removeEventListener("online", recheck);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, [isOffline, checkSession]);

  const isAdmin = role === "ADMIN";
  const canEdit = role === "ADMIN" || role === "EDITOR";

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        role,
        isAdmin,
        canEdit,
        isOffline,
        businessName,
        businessId,
        loading,
        refetch: checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return context;
}