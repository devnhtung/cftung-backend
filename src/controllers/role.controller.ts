import { Response } from "express";
import { AuthRequest } from "../types";
import { RoleService } from "../services/role.service";

export class RoleController {
  /**
   * GET /api/roles
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const roles = await RoleService.getAll();

      res.json({
        success: true,
        message: "Lấy danh sách vai trò thành công",
        data: roles,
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
   * GET /api/roles/:id
   */
  static async getById(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const role = await RoleService.getById(id);

      res.json({
        success: true,
        message: "Lấy thông tin vai trò thành công",
        data: role,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Không tìm thấy vai trò",
      });
    }
  }

  /**
   * POST /api/roles
   */
  static async create(req: AuthRequest, res: Response) {
    try {
      const role = await RoleService.create(req.body);

      res.status(201).json({
        success: true,
        message: "Tạo vai trò thành công",
        data: role,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Tạo vai trò thất bại",
      });
    }
  }

  /**
   * PUT /api/roles/:id
   */
  static async update(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const role = await RoleService.update(id, req.body);

      res.json({
        success: true,
        message: "Cập nhật vai trò thành công",
        data: role,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Cập nhật thất bại",
      });
    }
  }

  /**
   * DELETE /api/roles/:id
   */
  static async delete(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const result = await RoleService.delete(id);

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
