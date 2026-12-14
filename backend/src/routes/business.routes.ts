import { Router } from "express";
import { updateBusiness } from "../controllers/business.controller.js";
import {
  authenticate,
  requireRole,
  verifyCsrf,
} from "../middleware/auth.middleware.js";

export const businessRouter = Router();

businessRouter.patch(
  "/",
  authenticate,
  verifyCsrf,
  requireRole("ADMIN"),
  updateBusiness,
);