import { Router } from "express";
import { RoleController } from "../controllers/role.controller";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

// Tất cả routes đều cần authentication
router.use(authenticate);

// GET có thể cho employee xem
router.get("/", RoleController.getAll);
router.get("/:id", RoleController.getById);

// CUD chỉ admin
router.post("/", requireAdmin, RoleController.create);
router.put("/:id", requireAdmin, RoleController.update);
router.delete("/:id", requireAdmin, RoleController.delete);

export default router;
