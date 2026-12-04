import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Tag, Hash } from "lucide-react";
import { API_URL } from "../config.js";
import { useAuth } from "../context/AuthContext.js";
import styles from "./AuthPage.module.css";

export function JoinPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState(searchParams.get("code") ?? "");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { refetch } = useAuth();

  const handleSubmit = async () => {
    if (!email || !password || !inviteCode) {
      setError("Completá todos los campos");
      return;
    }
    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError(
        "La contraseña debe tener al menos 8 caracteres, una mayúscula y un número",
      );
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password, inviteCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Error al unirse al negocio");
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

      <h1 className={styles.title}>Unirse a un negocio</h1>
      <p className={styles.subtitle}>
        Ingresá el código que te compartió el admin
      </p>

      <div className={styles.form}>
        {error && <div className={styles.error}>{error}</div>}

        <div className="form-group">
          <label>Código de invitación</label>
          <div className={styles.inputWrap}>
            <Hash size={16} className={styles.inputIcon} />
            <input
              className="input-field"
              type="text"
              placeholder="ej. 5b07398e-333e-4512..."
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label>Email</label>
          <div className={styles.inputWrap}>
            <Mail size={16} className={styles.inputIcon} />
            <input
              className="input-field"
              type="email"
              placeholder="tu@email.com"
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
          {loading ? "Uniéndose..." : "Unirse al negocio"}
        </button>
      </div>

      <div className={styles.footer}>
        <p>
          ¿Querés crear tu propio negocio?{" "}
          <Link to="/register">Registrate</Link>
        </p>
        <p style={{ marginTop: 8 }}>
          ¿Ya tenés cuenta? <Link to="/login">Iniciá sesión</Link>
        </p>
      </div>
    </div>
  );
}