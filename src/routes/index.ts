import { Router } from "express";
import authRoutes from "./auth.routes";
import employeeRoutes from "./employee.routes";
import roleRoutes from "./role.routes";
import shiftTypeRoutes from "./shiftType.routes";
import shiftRoutes from "./shift.routes";
import shiftRegistrationRoutes from "./shiftRegistration.routes";
import attendanceRoutes from "./attendance.routes";
import taskRoutes from "./task.routes";
import checklistCompletionRoutes from "./checklistCompletion.routes";
import salaryRoutes from "./salary.routes";
import salaryAdvanceRoutes from "./salaryAdvance.routes";

const router = Router();

// API routes
router.use("/auth", authRoutes);
router.use("/employees", employeeRoutes);
router.use("/roles", roleRoutes);
router.use("/shift-types", shiftTypeRoutes);
router.use("/shifts", shiftRoutes);
router.use("/shift-registrations", shiftRegistrationRoutes);
router.use("/attendances", attendanceRoutes);
router.use("/tasks", taskRoutes);
router.use("/checklist-completions", checklistCompletionRoutes);
router.use("/salaries", salaryRoutes);
router.use("/salary-advances", salaryAdvanceRoutes);

// Health check
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString(),
  });
});

export default router;
