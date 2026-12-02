import { Router } from "express";
import {
  register,
  login,
  logout,
  getMe,
  setupMasterKey,
  updateProfile,
  requestLoginReset,
  confirmLoginReset,
  resetVaultAndMasterKey,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/forgot-login-password", requestLoginReset);
router.post("/reset-login-password", confirmLoginReset);

router.get("/me", protect, getMe);
router.post("/master-setup", protect, setupMasterKey);
router.patch("/profile", protect, updateProfile);
router.post("/reset-vault", protect, resetVaultAndMasterKey);

export default router;
