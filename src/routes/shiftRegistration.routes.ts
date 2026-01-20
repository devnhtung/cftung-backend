import { Router } from "express";
import { ShiftRegistrationController } from "../controllers/shiftRegistration.controller";
import {
  authenticate,
  requireAdmin,
  requireEmployee,
} from "../middleware/auth";

const router = Router();

// Tất cả routes đều cần authentication
router.use(authenticate);

// Employee routes
router.post("/register", requireEmployee, ShiftRegistrationController.register);
router.get(
  "/my-schedule",
  requireEmployee,
  ShiftRegistrationController.getMySchedule
);

// Admin routes
router.get("/", requireAdmin, ShiftRegistrationController.getAll);
router.get("/stats", requireAdmin, ShiftRegistrationController.getStats);
router.post("/:id/approve", requireAdmin, ShiftRegistrationController.approve);
router.post("/:id/reject", requireAdmin, ShiftRegistrationController.reject);

// Both can cancel (với logic check ownership)
router.delete("/:id", ShiftRegistrationController.cancel);

export default router;
