import { Router } from "express";
import { ShiftTypeController } from "../controllers/shiftType.controller";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

// Tất cả routes đều cần authentication
router.use(authenticate);

// GET có thể cho employee xem
router.get("/", ShiftTypeController.getAll);
router.get("/:id", ShiftTypeController.getById);

// CUD chỉ admin
router.post("/", requireAdmin, ShiftTypeController.create);
router.put("/:id", requireAdmin, ShiftTypeController.update);
router.delete("/:id", requireAdmin, ShiftTypeController.delete);

export default router;
