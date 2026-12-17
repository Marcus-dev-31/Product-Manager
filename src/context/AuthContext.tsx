import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { API_URL } from "../config.js";
import { claimOfflineData } from "../services/offlineProductService.js";

// Los mismos valores que el enum Role del backend.
export type Role = "ADMIN" | "EDITOR" | "VIEWER";

interface AuthState {
  isAuthenticated: boolean;
  role: Role | null;
  // Derivados del rol, para no repetir la comparación en cada pantalla.
  isAdmin: boolean; // Equipo y Configuración
  canEdit: boolean; // crear, editar, borrar e importar productos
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

  const checkSession = async () => {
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
      } else {
        setIsAuthenticated(false);
      }
    } catch {
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const isAdmin = role === "ADMIN";
  const canEdit = role === "ADMIN" || role === "EDITOR";

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        role,
        isAdmin,
        canEdit,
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