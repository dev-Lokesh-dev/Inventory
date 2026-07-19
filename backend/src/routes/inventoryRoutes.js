import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listItems,
  getItem,
  createItem,
  updateItem,
  deleteItem,
} from "../controllers/inventoryController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listItems);
router.post("/", createItem);
router.get("/:id", getItem);
router.put("/:id", updateItem);
router.delete("/:id", deleteItem);

export default router;
