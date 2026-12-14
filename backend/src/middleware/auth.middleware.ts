import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma.js";

// Los mismos valores que el enum Role de schema.prisma.
export type Role = "ADMIN" | "EDITOR" | "VIEWER";

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    businessId: string;
    role: Role;
  };
}

// Lo que guardamos adentro del JWT al iniciar sesión.
interface TokenPayload {
  userId: string;
  businessId: string;
  role: Role;
}

// Verifica la sesión y carga req.user.
//
// El token solo se usa para saber QUIÉN es el usuario (userId). El rol y
// el negocio se leen de la base en cada petición, porque los del token
// pueden estar viejos: el token dura 7 días y en ese tiempo al usuario
// le pueden cambiar el rol o lo pueden eliminar del equipo.
export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = req.cookies?.token;

  if (!token) {
    res.status(401).json({ error: "Token requerido" });
    return;
  }

  // 1. ¿El token es auténtico y no venció?
  let payload: TokenPayload;
  try {
    payload = jwt.verify(
      token,
      process.env.JWT_SECRET as string,
    ) as TokenPayload;
  } catch {
    res.status(401).json({ error: "Token inválido o expirado" });
    return;
  }

  // 2. ¿El usuario sigue existiendo? ¿Qué rol tiene HOY?
  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, businessId: true, role: true },
    });

    if (!user) {
      res.status(401).json({ error: "Tu cuenta ya no tiene acceso" });
      return;
    }

    req.user = {
      userId: user.id,
      businessId: user.businessId,
      role: user.role,
    };
  } catch (error) {
    console.error("Error verificando la sesión:", error);
    res.status(500).json({ error: "Error del servidor" });
    return;
  }

  // Fuera del try: si un controller de más adelante falla, ese error no
  // tiene que confundirse con un error al verificar la sesión.
  next();
}

// Deja pasar solo a los roles indicados. Va siempre después de
// authenticate, que es el que carga req.user.
//
// Uso: router.post("/", requireRole("ADMIN", "EDITOR"), createProduct)
//
// requireRole(...) no es el middleware: es una función que lo FABRICA.
// Recibe los roles permitidos y devuelve el (req, res, next) que usa
// Express, que "recuerda" esa lista.
export function requireRole(...allowed: Role[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !allowed.includes(req.user.role)) {
      res.status(403).json({
        error:
          allowed.length === 1 && allowed[0] === "ADMIN"
            ? "Acceso restringido a administradores"
            : "Tu rol no tiene permiso para hacer esto",
      });
      return;
    }
    next();
  };
}

export function verifyCsrf(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  const mutatingMethods = ["POST", "PUT", "PATCH", "DELETE"];

  if (!mutatingMethods.includes(req.method)) {
    next();
    return;
  }

  const csrfCookie = req.cookies?.csrfToken;
  const csrfHeader = req.headers["x-csrf-token"];

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    res.status(403).json({ error: "Token CSRF inválido" });
    return;
  }

  next();
}