import { Response } from "express";
import { AuthRequest } from "../types";
import { SalaryAdvanceService } from "../services/salaryAdvance.service";
import { AdvanceStatus } from "@prisma/client";

export class SalaryAdvanceController {
  /**
   * POST /api/salary-advances/request
   * Nhân viên yêu cầu ứng lương
   */
  static async request(req: AuthRequest, res: Response) {
    try {
      const employeeId = req.user!.employeeId;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể yêu cầu ứng lương",
        });
      }

      const { amount, notes } = req.body;

      if (!amount) {
        return res.status(400).json({
          success: false,
          message: "Số tiền ứng là bắt buộc",
        });
      }

      const advance = await SalaryAdvanceService.requestAdvance({
        employeeId,
        amount: parseFloat(amount),
        notes,
      });

      res.status(201).json({
        success: true,
        message: "Tạo yêu cầu ứng lương thành công",
        data: advance,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Tạo yêu cầu thất bại",
      });
    }
  }

  /**
   * GET /api/salary-advances
   * Admin xem tất cả yêu cầu
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const { employeeId, status, startDate, endDate, page, limit } = req.query;

      const result = await SalaryAdvanceService.getAll({
        employeeId: employeeId ? parseInt(employeeId as string) : undefined,
        status: status as AdvanceStatus,
        startDate: startDate as string,
        endDate: endDate as string,
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 50,
      });

      res.json({
        success: true,
        message: "Lấy danh sách yêu cầu thành công",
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
   * GET /api/salary-advances/my-advances
   * Nhân viên xem lịch sử ứng lương
   */
  static async getMyAdvances(req: AuthRequest, res: Response) {
    try {
      const employeeId = req.user!.employeeId;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể xem lịch sử",
        });
      }

      const { status } = req.query;

      const advances = await SalaryAdvanceService.getMyAdvances(employeeId, {
        status: status as AdvanceStatus,
      });

      res.json({
        success: true,
        message: "Lấy lịch sử ứng lương thành công",
        data: advances,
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
   * POST /api/salary-advances/:id/approve
   * Admin duyệt yêu cầu
   */
  static async approve(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const approverId = req.user!.id;

      const advance = await SalaryAdvanceService.approve(id, approverId);

      res.json({
        success: true,
        message: "Duyệt yêu cầu ứng lương thành công",
        data: advance,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Duyệt thất bại",
      });
    }
  }

  /**
   * POST /api/salary-advances/:id/reject
   * Admin từ chối yêu cầu
   */
  static async reject(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const approverId = req.user!.id;

      const advance = await SalaryAdvanceService.reject(id, approverId);

      res.json({
        success: true,
        message: "Từ chối yêu cầu ứng lương thành công",
        data: advance,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Từ chối thất bại",
      });
    }
  }

  /**
   * DELETE /api/salary-advances/:id
   * Nhân viên hủy yêu cầu
   */
  static async cancel(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const employeeId = req.user!.employeeId;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể hủy yêu cầu",
        });
      }

      const result = await SalaryAdvanceService.cancel(id, employeeId);

      res.json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Hủy yêu cầu thất bại",
      });
    }
  }

  /**
   * GET /api/salary-advances/stats
   * Thống kê ứng lương
   */
  static async getStats(req: AuthRequest, res: Response) {
    try {
      const { employeeId, startDate, endDate } = req.query;

      const stats = await SalaryAdvanceService.getStats({
        employeeId: employeeId ? parseInt(employeeId as string) : undefined,
        startDate: startDate as string,
        endDate: endDate as string,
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
