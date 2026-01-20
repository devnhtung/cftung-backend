import { Response, NextFunction } from "express";
import { AuthRequest } from "../types";
import { verifyAccessToken } from "../utils/jwt";

/**
 * Middleware xác thực JWT
 */
export const authenticate = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Lấy token từ header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Token không tồn tại",
      });
    }

    const token = authHeader.substring(7); // Bỏ "Bearer "

    // Verify token
    const decoded = verifyAccessToken(token);

    // Gắn user info vào request
    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Token không hợp lệ hoặc đã hết hạn",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Middleware kiểm tra quyền Admin
 */
export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (req.user?.userType !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Chỉ quản lý mới có quyền truy cập",
    });
  }
  next();
};

/**
 * Middleware kiểm tra quyền Employee hoặc Admin
 */
export const requireEmployee = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!["admin", "employee"].includes(req.user?.userType || "")) {
    return res.status(403).json({
      success: false,
      message: "Không có quyền truy cập",
    });
  }
  next();
};
