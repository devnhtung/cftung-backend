import { Router } from "express";
import { TaskController } from "../controllers/task.controller";
import {
  authenticate,
  requireAdmin,
  requireEmployee,
} from "../middleware/auth";

const router = Router();

// Tất cả routes đều cần authentication
router.use(authenticate);

// Employee routes
router.get("/my-tasks", requireEmployee, TaskController.getMyTasks);

// Both can view
router.get("/", TaskController.getAll);
router.get("/:id", TaskController.getById);

// Admin only
router.post("/", requireAdmin, TaskController.create);
router.post("/duplicate", requireAdmin, TaskController.duplicate);
router.put("/:id", requireAdmin, TaskController.update);
router.delete("/:id", requireAdmin, TaskController.delete);

export default router;
