import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Tag } from "lucide-react";
import { API_URL } from "../config.js";
import styles from "./AuthPage.module.css";

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  // Sin token en la URL ya se sabe que es un error: se arranca así
  // directamente, en vez de corregir el estado dentro del efecto.
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error",
  );
  const [error, setError] = useState(token ? "" : "Token inválido");

  useEffect(() => {
    if (!token) return;

    const verify = async () => {
      try {
        const res = await fetch(`${API_URL}/api/email/verify?token=${token}`);
        const data = await res.json();
        if (res.ok) {
          setStatus("success");
        } else {
          setStatus("error");
          setError(data.error || "Error al verificar el email");
        }
      } catch {
        setStatus("error");
        setError("Error de conexión con el servidor");
      }
    };

    verify();
  }, [token]);

  return (
    <div className={styles.page}>
      <div className={styles.logo}>
        <div className={styles.logoIcon}>
          <Tag size={22} />
        </div>
        <span className={styles.logoName}>Precify</span>
      </div>

      {status === "loading" && (
        <>
          <h1 className={styles.title}>Verificando...</h1>
          <p className={styles.subtitle}>Estamos verificando tu email</p>
        </>
      )}

      {status === "success" && (
        <>
          <h1 className={styles.title}>¡Email verificado!</h1>
          <p className={styles.subtitle}>Tu email fue verificado correctamente</p>
          <div className={styles.form}>
            <div className={styles.success}>
              ✓ Ya podés usar todas las funciones de Precify
            </div>
            <Link to="/" className={`${styles.submit} ${styles.submitLink}`}>
              Ir a la app
            </Link>
          </div>
        </>
      )}

      {status === "error" && (
        <>
          <h1 className={styles.title}>Link inválido</h1>
          <p className={styles.subtitle}>{error}</p>
          <div className={styles.footer}>
            <p>
              <Link to="/login">Volver al login</Link>
            </p>
          </div>
        </>
      )}
    </div>
  );
}