import { Router } from "express";
import { SalaryAdvanceController } from "../controllers/salaryAdvance.controller";
import {
  authenticate,
  requireAdmin,
  requireEmployee,
} from "../middleware/auth";

const router = Router();

// Tất cả routes đều cần authentication
router.use(authenticate);

// Employee routes
router.post("/request", requireEmployee, SalaryAdvanceController.request);
router.get(
  "/my-advances",
  requireEmployee,
  SalaryAdvanceController.getMyAdvances
);
router.delete("/:id", requireEmployee, SalaryAdvanceController.cancel);

// Admin routes
router.get("/", requireAdmin, SalaryAdvanceController.getAll);
router.get("/stats", requireAdmin, SalaryAdvanceController.getStats);
router.post("/:id/approve", requireAdmin, SalaryAdvanceController.approve);
router.post("/:id/reject", requireAdmin, SalaryAdvanceController.reject);

export default router;
