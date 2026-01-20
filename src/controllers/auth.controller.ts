import { Response } from "express";
import { AuthRequest } from "../types";
import { AuthService } from "../services/auth.service";

export class AuthController {
  /**
   * POST /api/auth/login
   */
  static async login(req: AuthRequest, res: Response) {
    try {
      const result = await AuthService.login(req.body);

      res.json({
        success: true,
        message: "Đăng nhập thành công",
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Đăng nhập thất bại",
      });
    }
  }

  /**
   * POST /api/auth/register-employee
   * Chỉ admin được phép
   */
  static async registerEmployee(req: AuthRequest, res: Response) {
    try {
      const result = await AuthService.registerEmployee(req.body);

      res.status(201).json({
        success: true,
        message: "Tạo tài khoản nhân viên thành công",
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Tạo tài khoản thất bại",
      });
    }
  }

  /**
   * POST /api/auth/refresh
   */
  static async refreshToken(req: AuthRequest, res: Response) {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(400).json({
          success: false,
          message: "Refresh token không tồn tại",
        });
      }

      const result = await AuthService.refreshToken(refreshToken);

      res.json({
        success: true,
        message: "Refresh token thành công",
        data: result,
      });
    } catch (error) {
      res.status(401).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Refresh token thất bại",
      });
    }
  }

  /**
   * POST /api/auth/change-password
   */
  static async changePassword(req: AuthRequest, res: Response) {
    try {
      const { oldPassword, newPassword } = req.body;
      const userId = req.user!.id;

      if (!oldPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          message: "Mật khẩu cũ và mới không được để trống",
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: "Mật khẩu mới phải có ít nhất 6 ký tự",
        });
      }

      const result = await AuthService.changePassword(
        userId,
        oldPassword,
        newPassword
      );

      res.json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Đổi mật khẩu thất bại",
      });
    }
  }

  /**
   * GET /api/auth/me
   */
  static async getProfile(req: AuthRequest, res: Response) {
    try {
      const user = req.user!;

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: "Lấy thông tin thất bại",
      });
    }
  }
}
