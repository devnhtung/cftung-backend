import { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";

/**
 * Global Error Handler
 */
export const errorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error("Error:", error);

  // Prisma Unique Constraint Error
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const field = (error.meta?.target as string[])?.join(", ") || "field";
      return res.status(400).json({
        success: false,
        message: `${field} đã tồn tại trong hệ thống`,
      });
    }

    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy dữ liệu",
      });
    }
  }

  // Validation Error
  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Dữ liệu không hợp lệ",
      error: error.message,
    });
  }

  // Default Error
  res.status(error.status || 500).json({
    success: false,
    message: error.message || "Lỗi server",
    error: process.env.NODE_ENV === "development" ? error : undefined,
  });
};

/**
 * 404 Handler
 */
export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} không tồn tại`,
  });
};
