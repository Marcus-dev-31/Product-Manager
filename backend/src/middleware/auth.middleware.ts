import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

// Los mismos valores que el enum Role de schema.prisma.
export type Role = "ADMIN" | "EDITOR" | "VIEWER";

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    businessId: string;
    role: Role;
  };
}

export function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  const token = req.cookies?.token;

  if (!token) {
    res.status(401).json({ error: "Token requerido" });
    return;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
      userId: string;
      businessId: string;
      role: Role;
    };
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: "Token inválido o expirado" });
  }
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