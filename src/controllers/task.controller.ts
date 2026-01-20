import { Response } from "express";
import { AuthRequest } from "../types";
import { TaskService } from "../services/task.service";

export class TaskController {
  /**
   * GET /api/tasks
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const { roleId, shiftTypeId, isMandatory } = req.query;

      const tasks = await TaskService.getAll({
        roleId: roleId ? parseInt(roleId as string) : undefined,
        shiftTypeId: shiftTypeId ? parseInt(shiftTypeId as string) : undefined,
        isMandatory:
          isMandatory === "true"
            ? true
            : isMandatory === "false"
            ? false
            : undefined,
      });

      res.json({
        success: true,
        message: "Lấy danh sách công việc thành công",
        data: tasks,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Lấy danh sách thất bại",
      });
    }
  }

  /**
   * GET /api/tasks/my-tasks
   * Lấy tasks cho nhân viên
   */
  static async getMyTasks(req: AuthRequest, res: Response) {
    try {
      const employeeId = req.user!.employeeId;
      const { shiftTypeId } = req.query;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể xem công việc",
        });
      }

      if (!shiftTypeId) {
        return res.status(400).json({
          success: false,
          message: "shiftTypeId là bắt buộc",
        });
      }

      const tasks = await TaskService.getForEmployee(
        employeeId,
        parseInt(shiftTypeId as string)
      );

      res.json({
        success: true,
        message: "Lấy danh sách công việc thành công",
        data: tasks,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Lấy danh sách thất bại",
      });
    }
  }

  /**
   * GET /api/tasks/:id
   */
  static async getById(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const task = await TaskService.getById(id);

      res.json({
        success: true,
        message: "Lấy thông tin công việc thành công",
        data: task,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Không tìm thấy công việc",
      });
    }
  }

  /**
   * POST /api/tasks
   */
  static async create(req: AuthRequest, res: Response) {
    try {
      const task = await TaskService.create(req.body);

      res.status(201).json({
        success: true,
        message: "Tạo công việc thành công",
        data: task,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Tạo công việc thất bại",
      });
    }
  }

  /**
   * PUT /api/tasks/:id
   */
  static async update(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const task = await TaskService.update(id, req.body);

      res.json({
        success: true,
        message: "Cập nhật công việc thành công",
        data: task,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Cập nhật thất bại",
      });
    }
  }

  /**
   * DELETE /api/tasks/:id
   */
  static async delete(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const result = await TaskService.delete(id);

      res.json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Xóa thất bại",
      });
    }
  }

  /**
   * POST /api/tasks/duplicate
   */
  static async duplicate(req: AuthRequest, res: Response) {
    try {
      const { fromShiftTypeId, toShiftTypeId } = req.body;

      if (!fromShiftTypeId || !toShiftTypeId) {
        return res.status(400).json({
          success: false,
          message: "fromShiftTypeId và toShiftTypeId là bắt buộc",
        });
      }

      const result = await TaskService.duplicateTasks(
        parseInt(fromShiftTypeId),
        parseInt(toShiftTypeId)
      );

      res.json({
        success: true,
        ...result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Sao chép thất bại",
      });
    }
  }
}
