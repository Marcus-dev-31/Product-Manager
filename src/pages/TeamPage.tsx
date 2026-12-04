import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  getTeam,
  getInviteCode,
  updateRole,
  removeUser,
  type TeamMember,
} from "../services/teamService.js";
import layout from "./SubPage.module.css";
import styles from "./TeamPage.module.css";

const roleClass: Record<TeamMember["role"], string> = {
  ADMIN: styles.roleAdmin,
  EDITOR: styles.roleEditor,
  VIEWER: styles.roleViewer,
};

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

  if (loading) return <div className={styles.loading}>Cargando...</div>;

  return (
    <div className={layout.page}>
      <div className={layout.header}>
        <button className={layout.back} onClick={() => navigate("/")}>
          ←
        </button>
        <h2>Equipo</h2>
      </div>

      <div className={styles.invite}>
        <p className={styles.inviteLabel}>Invitar al equipo</p>
        <p className={styles.inviteHint}>
          Compartí el link y tu equipo entra directo, sin escribir el código
        </p>
        <span className={styles.inviteCode}>{inviteCode}</span>
        <button className={styles.inviteShare} onClick={handleShare}>
          Compartir invitación
        </button>
        <button className={styles.inviteCopyLink} onClick={handleCopy}>
          {copied ? "¡Link copiado!" : "Copiar link"}
        </button>
      </div>

      <div>
        <p className={styles.sectionTitle}>Usuarios ({team.length})</p>
        {team.map((member) => (
          <div key={member.id} className={styles.member}>
            <div className={styles.memberInfo}>
              <span className={styles.memberEmail}>{member.email}</span>
              <span
                className={`${styles.role} ${roleClass[member.role]}`}
              >
                {roleLabel(member.role)}
              </span>
            </div>
            {member.role !== "ADMIN" && (
              <div className={styles.memberActions}>
                <select
                  className={styles.roleSelect}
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
                  className={styles.removeBtn}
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
          className={styles.confirmOverlay}
          onClick={() => setMemberToRemove(null)}
        >
          <div className={styles.confirm} onClick={(e) => e.stopPropagation()}>
            <p className={styles.confirmTitle}>¿Eliminar usuario?</p>
            <p className={styles.confirmText}>
              <strong>{memberToRemove.email}</strong> va a perder el acceso al
              negocio. Esta acción no se puede deshacer.
            </p>
            <div className={styles.confirmActions}>
              <button
                className={styles.confirmCancel}
                onClick={() => setMemberToRemove(null)}
              >
                Cancelar
              </button>
              <button
                className={styles.confirmDelete}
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