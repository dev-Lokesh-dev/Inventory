import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import {
  signup,
  login,
  logout,
  changePassword,
  getMe,
} from "../controllers/authController.js";

const router = Router();

router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);
router.post("/logout", requireAuth, logout);
router.post("/change-password", requireAuth, changePassword);
router.get("/me", requireAuth, getMe);

export default router;
