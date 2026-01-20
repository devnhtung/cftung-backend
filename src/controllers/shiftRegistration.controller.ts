import { Response } from "express";
import { AuthRequest } from "../types";
import { ShiftRegistrationService } from "../services/shiftRegistration.service";
import { RegistrationStatus } from "@prisma/client";

export class ShiftRegistrationController {
  /**
   * POST /api/shift-registrations/register
   * Nhân viên đăng ký ca
   */
  static async register(req: AuthRequest, res: Response) {
    try {
      const { shiftId } = req.body;
      const employeeId = req.user!.employeeId;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể đăng ký ca",
        });
      }

      const registration = await ShiftRegistrationService.register({
        shiftId,
        employeeId,
      });

      res.status(201).json({
        success: true,
        message: "Đăng ký ca thành công",
        data: registration,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Đăng ký thất bại",
      });
    }
  }

  /**
   * GET /api/shift-registrations
   * Admin xem tất cả đăng ký
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const { status, employeeId, shiftId, startDate, endDate, page, limit } =
        req.query;

      const result = await ShiftRegistrationService.getAll({
        status: status as RegistrationStatus,
        employeeId: employeeId ? parseInt(employeeId as string) : undefined,
        shiftId: shiftId ? parseInt(shiftId as string) : undefined,
        startDate: startDate as string,
        endDate: endDate as string,
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 50,
      });

      res.json({
        success: true,
        message: "Lấy danh sách đăng ký thành công",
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
   * GET /api/shift-registrations/my-schedule
   * Nhân viên xem lịch của mình
   */
  static async getMySchedule(req: AuthRequest, res: Response) {
    try {
      const employeeId = req.user!.employeeId;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể xem lịch",
        });
      }

      const { status, startDate, endDate } = req.query;

      const registrations = await ShiftRegistrationService.getMyRegistrations(
        employeeId,
        {
          status: status as RegistrationStatus,
          startDate: startDate as string,
          endDate: endDate as string,
        }
      );

      res.json({
        success: true,
        message: "Lấy lịch làm việc thành công",
        data: registrations,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Lấy lịch thất bại",
      });
    }
  }

  /**
   * POST /api/shift-registrations/:id/approve
   * Admin duyệt đăng ký
   */
  static async approve(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const approverId = req.user!.id;

      const registration = await ShiftRegistrationService.approve(
        id,
        approverId
      );

      res.json({
        success: true,
        message: "Duyệt đăng ký thành công",
        data: registration,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Duyệt thất bại",
      });
    }
  }

  /**
   * POST /api/shift-registrations/:id/reject
   * Admin từ chối đăng ký
   */
  static async reject(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const approverId = req.user!.id;

      const registration = await ShiftRegistrationService.reject(
        id,
        approverId
      );

      res.json({
        success: true,
        message: "Từ chối đăng ký thành công",
        data: registration,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Từ chối thất bại",
      });
    }
  }

  /**
   * DELETE /api/shift-registrations/:id
   * Hủy đăng ký
   */
  static async cancel(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const userId = req.user!.id;
      const isAdmin = req.user!.userType === "admin";

      const result = await ShiftRegistrationService.cancel(id, userId, isAdmin);

      res.json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Hủy đăng ký thất bại",
      });
    }
  }

  /**
   * GET /api/shift-registrations/stats
   * Thống kê đăng ký
   */
  static async getStats(req: AuthRequest, res: Response) {
    try {
      const { employeeId } = req.query;

      const stats = await ShiftRegistrationService.getStats({
        employeeId: employeeId ? parseInt(employeeId as string) : undefined,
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
