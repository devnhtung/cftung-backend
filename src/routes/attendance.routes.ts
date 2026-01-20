import { Router } from "express";
import { AttendanceController } from "../controllers/attendance.controller";
import {
  authenticate,
  requireAdmin,
  requireEmployee,
} from "../middleware/auth";

const router = Router();

// Tất cả routes đều cần authentication
router.use(authenticate);

// Employee routes
router.post("/check-in", requireEmployee, AttendanceController.checkIn);
router.post("/:id/check-out", requireEmployee, AttendanceController.checkOut);
router.post("/generate-qr", requireEmployee, AttendanceController.generateQR);
router.get("/my-history", requireEmployee, AttendanceController.getMyHistory);

// Admin routes
router.get("/", requireAdmin, AttendanceController.getAll);
router.get("/stats", AttendanceController.getStats); // Both can view

export default router;
