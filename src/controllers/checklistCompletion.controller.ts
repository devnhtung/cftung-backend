import { Response } from "express";
import { AuthRequest } from "../types";
import { ChecklistCompletionService } from "../services/checklistCompletion.service";
import { CompletionStatus } from "@prisma/client";

export class ChecklistCompletionController {
  /**
   * GET /api/checklist-completions/my-checklist
   * Nhân viên xem checklist của ca
   */
  static async getMyChecklist(req: AuthRequest, res: Response) {
    try {
      const employeeId = req.user!.employeeId;
      const { shiftRegistrationId } = req.query;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể xem checklist",
        });
      }

      if (!shiftRegistrationId) {
        return res.status(400).json({
          success: false,
          message: "shiftRegistrationId là bắt buộc",
        });
      }

      const result = await ChecklistCompletionService.getChecklistForShift(
        parseInt(shiftRegistrationId as string),
        employeeId
      );

      res.json({
        success: true,
        message: "Lấy checklist thành công",
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Lấy checklist thất bại",
      });
    }
  }

  /**
   * PUT /api/checklist-completions/:id
   * Nhân viên cập nhật trạng thái công việc
   */
  static async updateCompletion(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const employeeId = req.user!.employeeId;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể cập nhật",
        });
      }

      const completion = await ChecklistCompletionService.updateCompletion(
        id,
        employeeId,
        req.body
      );

      res.json({
        success: true,
        message: "Cập nhật công việc thành công",
        data: completion,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Cập nhật thất bại",
      });
    }
  }

  /**
   * POST /api/checklist-completions/:id/review
   * Quản lý đánh giá công việc
   */
  static async managerReview(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const { managerRating, managerNotes } = req.body;

      const completion = await ChecklistCompletionService.managerReview(id, {
        managerRating: managerRating ? parseFloat(managerRating) : undefined,
        managerNotes,
      });

      res.json({
        success: true,
        message: "Đánh giá thành công",
        data: completion,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Đánh giá thất bại",
      });
    }
  }

  /**
   * GET /api/checklist-completions
   * Admin xem tất cả completions
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const {
        shiftRegistrationId,
        employeeId,
        status,
        startDate,
        endDate,
        page,
        limit,
      } = req.query;

      const result = await ChecklistCompletionService.getAll({
        shiftRegistrationId: shiftRegistrationId
          ? parseInt(shiftRegistrationId as string)
          : undefined,
        employeeId: employeeId ? parseInt(employeeId as string) : undefined,
        status: status as CompletionStatus,
        startDate: startDate as string,
        endDate: endDate as string,
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 50,
      });

      res.json({
        success: true,
        message: "Lấy danh sách thành công",
        ...result,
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
   * GET /api/checklist-completions/performance
   * Thống kê hiệu suất
   */
  static async getPerformance(req: AuthRequest, res: Response) {
    try {
      const { employeeId, startDate, endDate } = req.query;

      // Nếu không phải admin, chỉ xem được stats của mình
      let targetEmployeeId: number;
      if (req.user!.userType === "admin") {
        if (!employeeId) {
          return res.status(400).json({
            success: false,
            message: "employeeId là bắt buộc",
          });
        }
        targetEmployeeId = parseInt(employeeId as string);
      } else {
        if (!req.user!.employeeId) {
          return res.status(400).json({
            success: false,
            message: "Chỉ nhân viên mới có thể xem hiệu suất",
          });
        }
        targetEmployeeId = req.user!.employeeId;
      }

      const stats = await ChecklistCompletionService.getPerformanceStats(
        targetEmployeeId,
        {
          startDate: startDate as string,
          endDate: endDate as string,
        }
      );

      res.json({
        success: true,
        message: "Lấy thống kê hiệu suất thành công",
        data: stats,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Lấy thống kê thất bại",
      });
    }
  }

  /**
   * DELETE /api/checklist-completions/:id
   */
  static async delete(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const result = await ChecklistCompletionService.delete(id);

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
}
