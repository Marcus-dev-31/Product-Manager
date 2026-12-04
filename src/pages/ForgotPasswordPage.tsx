import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowRight, Tag } from "lucide-react";
import { API_URL } from "../config.js";
import styles from "./AuthPage.module.css";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!email) {
      setError("Ingresá tu email");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/email/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) setSent(true);
    } catch {
      setError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.logo}>
        <div className={styles.logoIcon}>
          <Tag size={22} />
        </div>
        <span className={styles.logoName}>Precify</span>
      </div>

      <h1 className={styles.title}>Recuperar contraseña</h1>
      <p className={styles.subtitle}>
        Ingresá tu email y te mandamos un link para restablecer tu contraseña
      </p>

      {sent ? (
        <div className={styles.form}>
          <div className={styles.success}>
            ✓ Si el email existe, vas a recibir un link en los próximos minutos
          </div>
          <Link
            to="/login"
            className={styles.submit}
            style={{ textDecoration: "none", textAlign: "center" }}
          >
            Volver al login
          </Link>
        </div>
      ) : (
        <div className={styles.form}>
          {error && <div className={styles.error}>{error}</div>}
          <div className="form-group">
            <label>Email</label>
            <div className={styles.inputWrap}>
              <Mail size={16} className={styles.inputIcon} />
              <input
                className="input-field"
                type="email"
                placeholder="tu@negocio.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit();
                }}
              />
            </div>
          </div>
          <button
            className={styles.submit}
            onClick={handleSubmit}
            disabled={loading}
          >
            <ArrowRight size={18} />
            {loading ? "Enviando..." : "Enviar link"}
          </button>
        </div>
      )}

      <div className={styles.footer}>
        <p>
          ¿Recordaste tu contraseña? <Link to="/login">Iniciá sesión</Link>
        </p>
      </div>
    </div>
  );
}