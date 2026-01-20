import { Router } from "express";
import { ShiftController } from "../controllers/shift.controller";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

// Tất cả routes đều cần authentication
router.use(authenticate);

// GET có thể cho employee xem
router.get("/", ShiftController.getAll);
router.get("/week-schedule", ShiftController.getWeekSchedule);
router.get("/:id", ShiftController.getById);

// CUD chỉ admin
router.post("/", requireAdmin, ShiftController.create);
router.post("/bulk", requireAdmin, ShiftController.createBulk);
router.put("/:id", requireAdmin, ShiftController.update);
router.delete("/:id", requireAdmin, ShiftController.delete);

export default router;
