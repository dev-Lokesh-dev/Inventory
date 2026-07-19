import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listCategories,
  createCategory,
  renameCategory,
  deleteCategory,
} from "../controllers/categoryController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listCategories);
router.post("/", createCategory);
router.patch("/:id", renameCategory);
router.delete("/:id", deleteCategory);

export default router;
