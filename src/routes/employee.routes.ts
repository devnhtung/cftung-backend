import { Router } from "express";
import { EmployeeController } from "../controllers/employee.controller";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

// Tất cả routes đều cần authentication
router.use(authenticate);

// Stats (đặt trước :id để tránh conflict)
router.get("/stats", requireAdmin, EmployeeController.getStats);

// CRUD
router.get("/", EmployeeController.getAll);
router.get("/:id", EmployeeController.getById);
router.put("/:id", requireAdmin, EmployeeController.update);
router.delete("/:id", requireAdmin, EmployeeController.delete);

// Actions
router.post("/:id/deactivate", requireAdmin, EmployeeController.deactivate);
router.post("/:id/activate", requireAdmin, EmployeeController.activate);

export default router;
