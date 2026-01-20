import { Router } from "express";
import { SalaryController } from "../controllers/salary.controller";
import {
  authenticate,
  requireAdmin,
  requireEmployee,
} from "../middleware/auth";

const router = Router();

// Tất cả routes đều cần authentication
router.use(authenticate);

// Employee routes
router.get("/my-salaries", requireEmployee, SalaryController.getMySalaries);

// Both can view stats
router.get("/stats", SalaryController.getStats);

// Admin routes
router.post("/generate", requireAdmin, SalaryController.generate);
router.get("/", requireAdmin, SalaryController.getAll);
router.put("/:id", requireAdmin, SalaryController.update);
router.post("/:id/mark-paid", requireAdmin, SalaryController.markPaid);
router.delete("/:id", requireAdmin, SalaryController.delete);

// Detail (both can view, but with permission check)
router.get("/:id", SalaryController.getById);

export default router;
