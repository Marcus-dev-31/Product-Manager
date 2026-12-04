import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Tag } from "lucide-react";
import { API_URL } from "../config.js";
import { useAuth } from "../context/AuthContext.js";
import styles from "./AuthPage.module.css";

export const LoginPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { refetch } = useAuth();

  const handleSubmit = async () => {
    if (!email || !password) {
      setError("Completá todos los campos");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Error al iniciar sesión");
        return;
      }
      localStorage.setItem("businessName", data.businessName);
      localStorage.setItem("role", data.role);
      localStorage.setItem("businessId", data.businessId);
      await refetch();
      navigate("/");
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

      <h1 className={styles.title}>Bienvenido de vuelta</h1>
      <p className={styles.subtitle}>Ingresá tus datos para continuar</p>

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

        <div className="form-group">
          <label>Contraseña</label>
          <div className={styles.inputWrap}>
            <Lock size={16} className={styles.inputIcon} />
            <input
              className="input-field"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSubmit();
              }}
            />
            <button
              className={styles.inputToggle}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button
          className={styles.submit}
          onClick={handleSubmit}
          disabled={loading}
        >
          <ArrowRight size={18} />
          {loading ? "Entrando..." : "Entrar"}
        </button>
      </div>

      <div className={styles.footer}>
        <p>
          ¿No tenés cuenta? <Link to="/register">Registrate</Link>
        </p>
        <p className={styles.footerSpacing}>
          ¿Olvidaste tu contraseña?{" "}
          <Link to="/forgot-password">Recuperala acá</Link>
        </p>
      </div>
    </div>
  );
};