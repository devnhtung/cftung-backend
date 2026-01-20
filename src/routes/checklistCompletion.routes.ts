import { Router } from "express";
import { ChecklistCompletionController } from "../controllers/checklistCompletion.controller";
import {
  authenticate,
  requireAdmin,
  requireEmployee,
} from "../middleware/auth";

const router = Router();

// Tất cả routes đều cần authentication
router.use(authenticate);

// Employee routes
router.get(
  "/my-checklist",
  requireEmployee,
  ChecklistCompletionController.getMyChecklist
);
router.put(
  "/:id",
  requireEmployee,
  ChecklistCompletionController.updateCompletion
);

// Performance stats (both can view, but employee only sees their own)
router.get("/performance", ChecklistCompletionController.getPerformance);

// Admin routes
router.get("/", requireAdmin, ChecklistCompletionController.getAll);
router.post(
  "/:id/review",
  requireAdmin,
  ChecklistCompletionController.managerReview
);
router.delete("/:id", requireAdmin, ChecklistCompletionController.delete);

export default router;
