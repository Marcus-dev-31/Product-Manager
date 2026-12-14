import { Router } from "express";
import {
  getTeam,
  getInviteCode,
  updateRole,
  removeUser,
} from "../controllers/team.controller.js";
import {
  authenticate,
  requireRole,
  verifyCsrf,
} from "../middleware/auth.middleware.js";

export const teamRouter = Router();

// Todo lo de Equipo es solo para el ADMIN.
const adminOnly = requireRole("ADMIN");

teamRouter.get("/", authenticate, adminOnly, getTeam);
teamRouter.get("/invite-code", authenticate, adminOnly, getInviteCode);
teamRouter.patch("/:id/role", authenticate, verifyCsrf, adminOnly, updateRole);
teamRouter.delete("/:id", authenticate, verifyCsrf, adminOnly, removeUser);