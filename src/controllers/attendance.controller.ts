import { Response } from "express";
import { AuthRequest } from "../types";
import { AttendanceService } from "../services/attendance.service";

export class AttendanceController {
  /**
   * POST /api/attendances/check-in
   * Nhân viên check-in
   */
  static async checkIn(req: AuthRequest, res: Response) {
    try {
      const { shiftRegistrationId, latitude, longitude, qrData } = req.body;
      const employeeId = req.user!.employeeId;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể check-in",
        });
      }

      if (!latitude || !longitude) {
        return res.status(400).json({
          success: false,
          message: "Vui lòng cung cấp tọa độ GPS",
        });
      }

      const result = await AttendanceService.checkIn({
        shiftRegistrationId,
        employeeId,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        qrData,
      });

      res.status(201).json({
        success: true,
        message: result.message,
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Check-in thất bại",
      });
    }
  }

  /**
   * POST /api/attendances/:id/check-out
   * Nhân viên check-out
   */
  static async checkOut(req: AuthRequest, res: Response) {
    try {
      const attendanceId = parseInt(req.params.id);
      const { latitude, longitude } = req.body;
      const employeeId = req.user!.employeeId;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể check-out",
        });
      }

      if (!latitude || !longitude) {
        return res.status(400).json({
          success: false,
          message: "Vui lòng cung cấp tọa độ GPS",
        });
      }

      const result = await AttendanceService.checkOut({
        attendanceId,
        employeeId,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
      });

      res.json({
        success: true,
        message: result.message,
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Check-out thất bại",
      });
    }
  }

  /**
   * POST /api/attendances/generate-qr
   * Generate QR code để check-in
   */
  static async generateQR(req: AuthRequest, res: Response) {
    try {
      const { shiftRegistrationId } = req.body;
      const employeeId = req.user!.employeeId;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể tạo QR",
        });
      }

      const result = await AttendanceService.generateQRForCheckIn(
        shiftRegistrationId,
        employeeId
      );

      res.json({
        success: true,
        message: "Tạo QR code thành công",
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Tạo QR thất bại",
      });
    }
  }

  /**
   * GET /api/attendances/my-history
   * Nhân viên xem lịch sử chấm công của mình
   */
  static async getMyHistory(req: AuthRequest, res: Response) {
    try {
      const employeeId = req.user!.employeeId;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          message: "Chỉ nhân viên mới có thể xem lịch sử",
        });
      }

      const { startDate, endDate, page, limit } = req.query;

      const result = await AttendanceService.getMyAttendance(employeeId, {
        startDate: startDate as string,
        endDate: endDate as string,
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 50,
      });

      res.json({
        success: true,
        message: "Lấy lịch sử chấm công thành công",
        ...result,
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
   * GET /api/attendances
   * Admin xem tất cả lịch sử chấm công
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const { employeeId, startDate, endDate, verified, page, limit } =
        req.query;

      const result = await AttendanceService.getAll({
        employeeId: employeeId ? parseInt(employeeId as string) : undefined,
        startDate: startDate as string,
        endDate: endDate as string,
        verified:
          verified === "true" ? true : verified === "false" ? false : undefined,
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 50,
      });

      res.json({
        success: true,
        message: "Lấy lịch sử chấm công thành công",
        ...result,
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
   * GET /api/attendances/stats
   * Thống kê chấm công
   */
  static async getStats(req: AuthRequest, res: Response) {
    try {
      const { employeeId, startDate, endDate } = req.query;

      const stats = await AttendanceService.getStats({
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
