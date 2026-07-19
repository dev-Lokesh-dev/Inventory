import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Category from "../models/Category.js";
import UserSettings from "../models/UserSettings.js";
import { signToken } from "../utils/jwt.js";

const DEFAULT_CATEGORIES = ["LBL Cards", "Reminder Cards", "Visual Cards", "Gift Items"];

const publicUser = (user) => ({ id: user._id, email: user.email });

export async function signup(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters." });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ email: email.toLowerCase(), passwordHash });

    // Seed default categories and settings for the new user.
    await Category.insertMany(
      DEFAULT_CATEGORIES.map((name) => ({ user: user._id, name, isDefault: true }))
    );
    await UserSettings.create({ user: user._id });

    const token = signToken(user._id.toString());
    return res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = signToken(user._id.toString());
    return res.json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

// JWTs are stateless, so "logout" is a client-side action (discard the token).
// This endpoint exists for a consistent API contract and future token-blacklist support.
export function logout(_req, res) {
  return res.json({ message: "Logged out." });
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: "Current and new password are required." });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: "New password must be at least 8 characters." });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: "Current password is incorrect." });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    return res.json({ message: "Password updated." });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    return res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}
