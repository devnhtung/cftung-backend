import { Response } from "express";
import { AuthRequest } from "../types";
import { ShiftService } from "../services/shift.service";

export class ShiftController {
  /**
   * GET /api/shifts
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const { startDate, endDate, shiftTypeId, page, limit } = req.query;

      const result = await ShiftService.getAll({
        startDate: startDate as string,
        endDate: endDate as string,
        shiftTypeId: shiftTypeId ? parseInt(shiftTypeId as string) : undefined,
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 50,
      });

      res.json({
        success: true,
        message: "Lấy danh sách ca làm việc thành công",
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
   * GET /api/shifts/week-schedule
   */
  static async getWeekSchedule(req: AuthRequest, res: Response) {
    try {
      const { startDate } = req.query;

      if (!startDate) {
        return res.status(400).json({
          success: false,
          message: "startDate là bắt buộc",
        });
      }

      const schedule = await ShiftService.getWeekSchedule(startDate as string);

      res.json({
        success: true,
        message: "Lấy lịch tuần thành công",
        data: schedule,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Lấy lịch thất bại",
      });
    }
  }

  /**
   * GET /api/shifts/:id
   */
  static async getById(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const shift = await ShiftService.getById(id);

      res.json({
        success: true,
        message: "Lấy thông tin ca làm việc thành công",
        data: shift,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error instanceof Error ? error.message : "Không tìm thấy ca",
      });
    }
  }

  /**
   * POST /api/shifts
   */
  static async create(req: AuthRequest, res: Response) {
    try {
      const shift = await ShiftService.create(req.body);

      res.status(201).json({
        success: true,
        message: "Tạo ca làm việc thành công",
        data: shift,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Tạo ca thất bại",
      });
    }
  }

  /**
   * POST /api/shifts/bulk
   */
  static async createBulk(req: AuthRequest, res: Response) {
    try {
      const result = await ShiftService.createBulk(req.body);

      res.status(201).json({
        success: true,
        ...result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Tạo ca hàng loạt thất bại",
      });
    }
  }

  /**
   * PUT /api/shifts/:id
   */
  static async update(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const shift = await ShiftService.update(id, req.body);

      res.json({
        success: true,
        message: "Cập nhật ca làm việc thành công",
        data: shift,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Cập nhật thất bại",
      });
    }
  }

  /**
   * DELETE /api/shifts/:id
   */
  static async delete(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const result = await ShiftService.delete(id);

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
