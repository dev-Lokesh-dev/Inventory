import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { createDispatch, listDispatches, getDispatch } from "../controllers/dispatchController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listDispatches);
router.post("/", createDispatch);
router.get("/:id", getDispatch);

export default router;
