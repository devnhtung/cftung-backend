import { Response } from "express";
import { AuthRequest } from "../types";
import { SalaryService } from "../services/salary.service";

export class SalaryController {
  /**
   * POST /api/salaries/generate
   * Admin tạo lương cho nhân viên
   */
  static async generate(req: AuthRequest, res: Response) {
    try {
      const { employeeId, month, year } = req.body;

      if (!employeeId || !month || !year) {
        return res.status(400).json({
          success: false,
          message: "employeeId, month, year là bắt buộc",
        });
      }

      const salary = await SalaryService.generateSalary({
        employeeId: parseInt(employeeId),
        month: parseInt(month),
        year: parseInt(year),
      });

      res.status(201).json({
        success: true,
        message: "Tạo bảng lương thành công",
        data: salary,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Tạo lương thất bại",
      });
    }
  }

  /**
   * GET /api/salaries
   * Admin xem tất cả lương
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const { employeeId, month, year, status, page, limit } = req.query;

      const result = await SalaryService.getAll({
        employeeId: employeeId ? parseInt(employeeId as string) : undefined,
        month: month ? parseInt(month as string) : undefined,
        year: year ? parseInt(year as string) : undefined,
        status: status as "pending" | "paid",
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 50,
      });

      res.json({
        success: true,
        message: "Lấy danh sách lương thành công",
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
   * GET /api/salaries/my-salaries
   * Nhân viên xem lương của mình
   */
  static async getMySalaries(req: AuthRequest, res: Response) {
    try {
      const employeeId = req.user!.employeeId;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể xem lương",
        });
      }

      const { year, status } = req.query;

      const salaries = await SalaryService.getMySalaries(employeeId, {
        year: year ? parseInt(year as string) : undefined,
        status: status as "pending" | "paid",
      });

      res.json({
        success: true,
        message: "Lấy lịch sử lương thành công",
        data: salaries,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Lấy lịch sử thất bại",
      });
    }
  }

  /**
   * GET /api/salaries/:id
   * Xem chi tiết lương
   */
  static async getById(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const salary = await SalaryService.getById(id);

      // Nếu không phải admin, kiểm tra quyền sở hữu
      if (req.user!.userType !== "admin") {
        if (salary.employeeId !== req.user!.employeeId) {
          return res.status(403).json({
            success: false,
            message: "Bạn không có quyền xem bảng lương này",
          });
        }
      }

      res.json({
        success: true,
        message: "Lấy chi tiết lương thành công",
        data: salary,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Không tìm thấy bảng lương",
      });
    }
  }

  /**
   * PUT /api/salaries/:id
   * Admin cập nhật bonus/penalty
   */
  static async update(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const salary = await SalaryService.updateSalary(id, req.body);

      res.json({
        success: true,
        message: "Cập nhật lương thành công",
        data: salary,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Cập nhật thất bại",
      });
    }
  }

  /**
   * POST /api/salaries/:id/mark-paid
   * Admin đánh dấu đã thanh toán
   */
  static async markPaid(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const salary = await SalaryService.markAsPaid(id);

      res.json({
        success: true,
        message: "Đánh dấu đã thanh toán thành công",
        data: salary,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Đánh dấu thất bại",
      });
    }
  }

  /**
   * DELETE /api/salaries/:id
   */
  static async delete(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const result = await SalaryService.delete(id);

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
   * GET /api/salaries/stats
   * Thống kê lương
   */
  static async getStats(req: AuthRequest, res: Response) {
    try {
      const { employeeId, year } = req.query;

      const stats = await SalaryService.getStats({
        employeeId: employeeId ? parseInt(employeeId as string) : undefined,
        year: year ? parseInt(year as string) : undefined,
      });

      res.json({
        success: true,
        message: "Lấy thống kê thành công",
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
}
