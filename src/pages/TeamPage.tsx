import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  getTeam,
  getInviteCode,
  updateRole,
  removeUser,
  TeamMember,
} from "../services/teamService.js";
import layout from "./SubPage.module.css";

export function TeamPage() {
  const navigate = useNavigate();
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<TeamMember | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [members, codeRes] = await Promise.all([
          getTeam(),
          getInviteCode(),
        ]);
        setTeam(members);
        setInviteCode(codeRes.inviteCode);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const inviteLink = `https://precify.marcusveliz.dev/join?code=${inviteCode}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const message = `Te invito a unirte a nuestro negocio en Precify: ${inviteLink}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: "Invitación a Precify", text: message });
      } catch {
        // el usuario canceló el menú de compartir, no hacemos nada
      }
      return;
    }

    // Fallback para compu: copiamos el link completo
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRoleChange = async (id: string, role: "EDITOR" | "VIEWER") => {
    const updated = await updateRole(id, role);
    setTeam((prev) =>
      prev.map((m) => (m.id === id ? { ...m, role: updated.role } : m)),
    );
  };

  const handleConfirmRemove = async () => {
    if (!memberToRemove) return;
    await removeUser(memberToRemove.id);
    setTeam((prev) => prev.filter((m) => m.id !== memberToRemove.id));
    setMemberToRemove(null);
  };

  const roleLabel = (role: string) => {
    if (role === "ADMIN") return "Admin";
    if (role === "EDITOR") return "Editor";
    return "Solo lectura";
  };

  if (loading) return <div className="team-loading">Cargando...</div>;

  return (
    <div className="team-page">
      <div className="team-header">
        <button className={layout.back} onClick={() => navigate("/")}>
          ←
        </button>
        <h2>Equipo</h2>
      </div>

      <div className="team-invite">
        <p className="team-invite-label">Invitar al equipo</p>
        <p className="team-invite-hint">
          Compartí el link y tu equipo entra directo, sin escribir el código
        </p>
        <span className="team-invite-code">{inviteCode}</span>
        <button className="team-invite-share" onClick={handleShare}>
          Compartir invitación
        </button>
        <button className="team-invite-copy-link" onClick={handleCopy}>
          {copied ? "¡Link copiado!" : "Copiar link"}
        </button>
      </div>

      <div className="team-list">
        <p className="team-section-title">Usuarios ({team.length})</p>
        {team.map((member) => (
          <div key={member.id} className="team-member">
            <div className="team-member-info">
              <span className="team-member-email">{member.email}</span>
              <span
                className={`team-member-role team-member-role--${member.role.toLowerCase()}`}
              >
                {roleLabel(member.role)}
              </span>
            </div>
            {member.role !== "ADMIN" && (
              <div className="team-member-actions">
                <select
                  className="team-role-select"
                  value={member.role}
                  onChange={(e) =>
                    handleRoleChange(
                      member.id,
                      e.target.value as "EDITOR" | "VIEWER",
                    )
                  }
                >
                  <option value="EDITOR">Editor</option>
                  <option value="VIEWER">Solo lectura</option>
                </select>
                <button
                  className="team-remove-btn"
                  onClick={() => setMemberToRemove(member)}
                >
                  Eliminar
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {memberToRemove && (
        <div
          className="team-confirm-overlay"
          onClick={() => setMemberToRemove(null)}
        >
          <div className="team-confirm" onClick={(e) => e.stopPropagation()}>
            <p className="team-confirm-title">¿Eliminar usuario?</p>
            <p className="team-confirm-text">
              <strong>{memberToRemove.email}</strong> va a perder el acceso al
              negocio. Esta acción no se puede deshacer.
            </p>
            <div className="team-confirm-actions">
              <button
                className="team-confirm-cancel"
                onClick={() => setMemberToRemove(null)}
              >
                Cancelar
              </button>
              <button
                className="team-confirm-delete"
                onClick={handleConfirmRemove}
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}