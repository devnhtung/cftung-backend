import { Request } from "express";

// Extend Express Request với user info
export interface AuthRequest extends Request {
  user?: {
    id: number;
    username: string;
    userType: "admin" | "employee" | "customer";
    employeeId?: number;
  };
}

// Login Request
export interface LoginRequest {
  username: string;
  password: string;
}

// Register Request
export interface RegisterEmployeeRequest {
  fullName: string;
  phone: string;
  address?: string;
  dob?: string;
  cccd: string;
  joinDate: string;
  roleId: number;
  salaryCoefficient?: number;
  username: string;
  password: string;
}

// JWT Payload
export interface JWTPayload {
  id: number;
  username: string;
  userType: "admin" | "employee" | "customer";
  employeeId?: number;
}

// API Response
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

// Pagination
export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
