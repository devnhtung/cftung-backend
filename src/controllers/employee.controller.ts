import { Response } from "express";
import { AuthRequest } from "../types";
import { EmployeeService } from "../services/employee.service";

export class EmployeeController {
  /**
   * GET /api/employees
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const { page, limit, search, roleId, active } = req.query;

      const result = await EmployeeService.getAll({
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 10,
        search: search as string,
        roleId: roleId ? parseInt(roleId as string) : undefined,
        active:
          active === "true" ? true : active === "false" ? false : undefined,
      });

      res.json({
        success: true,
        message: "Lấy danh sách nhân viên thành công",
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
   * GET /api/employees/:id
   */
  static async getById(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const employee = await EmployeeService.getById(id);

      res.json({
        success: true,
        message: "Lấy thông tin nhân viên thành công",
        data: employee,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Không tìm thấy nhân viên",
      });
    }
  }

  /**
   * PUT /api/employees/:id
   */
  static async update(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const employee = await EmployeeService.update(id, req.body);

      res.json({
        success: true,
        message: "Cập nhật nhân viên thành công",
        data: employee,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Cập nhật thất bại",
      });
    }
  }

  /**
   * POST /api/employees/:id/deactivate
   */
  static async deactivate(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const result = await EmployeeService.deactivate(id);

      res.json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Vô hiệu hóa thất bại",
      });
    }
  }

  /**
   * POST /api/employees/:id/activate
   */
  static async activate(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const result = await EmployeeService.activate(id);

      res.json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Kích hoạt thất bại",
      });
    }
  }

  /**
   * DELETE /api/employees/:id
   */
  static async delete(req: AuthRequest, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const result = await EmployeeService.delete(id);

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
   * GET /api/employees/stats
   */
  static async getStats(req: AuthRequest, res: Response) {
    try {
      const stats = await EmployeeService.getStats();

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
