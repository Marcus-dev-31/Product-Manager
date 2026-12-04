import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { updateBusiness } from "../services/businessService.js";
import layout from "./SubPage.module.css";

export function SettingsPage() {
  const navigate = useNavigate();
  const [name, setName] = useState(localStorage.getItem("businessName") ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setLoading(true);
    setError("");
    setSuccess(false);
    try {
      const res = await updateBusiness(name);
      localStorage.setItem("businessName", res.businessName);
      setSuccess(true);
    } catch {
      setError("No se pudo actualizar el nombre");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={layout.page}>
      <div className={layout.header}>
        <button className={layout.back} onClick={() => navigate("/")}>
          ←
        </button>
        <h2>Configuración</h2>
      </div>

      <div className={layout.section}>
        <label className={layout.label}>Nombre del negocio</label>
        <input
          className={layout.input}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre del negocio"
        />
        {error && <p className={layout.error}>{error}</p>}
        {success && <p className={layout.success}>¡Guardado!</p>}
        <button
          className={layout.save}
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? "Guardando..." : "Guardar cambios"}
        </button>
      </div>
    </div>
  );
}