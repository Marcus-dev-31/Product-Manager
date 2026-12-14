import { Router } from "express";
import {
  authenticate,
  verifyCsrf,
  requireRole,
} from "../middleware/auth.middleware.js";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductHistory,
} from "../controllers/products.controller.js";

const router = Router();

router.use(authenticate);
router.use(verifyCsrf);

// Ver: los tres roles. Modificar: solo ADMIN y EDITOR.
const canEdit = requireRole("ADMIN", "EDITOR");

router.get("/", getProducts);
router.post("/", canEdit, createProduct);
router.put("/:id", canEdit, updateProduct);
router.delete("/:id", canEdit, deleteProduct);
router.get("/:id/history", getProductHistory);

export default router;