import { Response } from "express";
import { AuthRequest } from "../types";
import { ShiftTypeService } from "../services/shiftType.service";

export class ShiftTypeController {
  /**
   * GET /api/shift-types
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const shiftTypes = await ShiftTypeService.getAll();

      res.json({
        success: true,
        message: "Lấy danh sách loại ca thành công",
        data: shiftTypes,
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
   * GET /api/shift-types/:id
   */
  static async getById(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const shiftType = await ShiftTypeService.getById(id);

      res.json({
        success: true,
        message: "Lấy thông tin loại ca thành công",
        data: shiftType,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Không tìm thấy loại ca",
      });
    }
  }

  /**
   * POST /api/shift-types
   */
  static async create(req: AuthRequest, res: Response) {
    try {
      const shiftType = await ShiftTypeService.create(req.body);

      res.status(201).json({
        success: true,
        message: "Tạo loại ca thành công",
        data: shiftType,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Tạo loại ca thất bại",
      });
    }
  }

  /**
   * PUT /api/shift-types/:id
   */
  static async update(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const shiftType = await ShiftTypeService.update(id, req.body);

      res.json({
        success: true,
        message: "Cập nhật loại ca thành công",
        data: shiftType,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Cập nhật thất bại",
      });
    }
  }

  /**
   * DELETE /api/shift-types/:id
   */
  static async delete(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const result = await ShiftTypeService.delete(id);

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
