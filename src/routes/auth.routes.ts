import { Router } from "express";
import { AuthController } from "../controllers/auth.controller";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

// Public routes
router.post("/login", AuthController.login);
router.post("/refresh", AuthController.refreshToken);

// Protected routes
router.get("/me", authenticate, AuthController.getProfile);
router.post("/change-password", authenticate, AuthController.changePassword);

// Admin only
router.post(
  "/register-employee",
  authenticate,
  requireAdmin,
  AuthController.registerEmployee
);

export default router;
