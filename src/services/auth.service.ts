import bcrypt from "bcrypt";
import prisma from "../config/database";
import { generateTokenPair, verifyRefreshToken } from "../utils/jwt";
import { LoginRequest, RegisterEmployeeRequest } from "../types";

const SALT_ROUNDS = 10;

export class AuthService {
  /**
   * Login
   */
  static async login(credentials: LoginRequest) {
    const { username, password } = credentials;

    // Tìm user
    const user = await prisma.user.findUnique({
      where: { username, deletedAt: null },
      include: {
        employee: {
          select: {
            id: true,
            fullName: true,
            roleId: true,
            active: true,
          },
        },
      },
    });

    if (!user) {
      throw new Error("Tên đăng nhập hoặc mật khẩu không đúng");
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new Error("Tên đăng nhập hoặc mật khẩu không đúng");
    }

    // Check employee active
    if (
      user.userType === "employee" &&
      user.employee &&
      !user.employee.active
    ) {
      throw new Error("Tài khoản nhân viên đã bị vô hiệu hóa");
    }

    // Generate tokens
    const tokens = generateTokenPair({
      id: user.id,
      username: user.username,
      userType: user.userType,
      employeeId: user.employeeId || undefined,
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        userType: user.userType,
        employeeId: user.employeeId,
        employee: user.employee,
      },
      ...tokens,
    };
  }

  /**
   * Register Employee (chỉ admin)
   */
  static async registerEmployee(data: RegisterEmployeeRequest) {
    const { username, password, ...employeeData } = data;

    // Hash password
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Tạo transaction để đảm bảo consistency
    const result = await prisma.$transaction(async (tx) => {
      // Tạo employee
      const employee = await tx.employee.create({
        data: {
          ...employeeData,
          dob: employeeData.dob ? new Date(employeeData.dob) : null,
          joinDate: new Date(employeeData.joinDate),
        },
      });

      // Tạo user
      const user = await tx.user.create({
        data: {
          username,
          passwordHash,
          userType: "employee",
          employeeId: employee.id,
        },
      });

      return { employee, user };
    });

    return {
      id: result.employee.id,
      username: result.user.username,
      fullName: result.employee.fullName,
    };
  }

  /**
   * Refresh Token
   */
  static async refreshToken(refreshToken: string) {
    try {
      const decoded = verifyRefreshToken(refreshToken);

      // Verify user vẫn tồn tại
      const user = await prisma.user.findUnique({
        where: { id: decoded.id, deletedAt: null },
      });

      if (!user) {
        throw new Error("User không tồn tại");
      }

      // Generate new tokens
      return generateTokenPair({
        id: user.id,
        username: user.username,
        userType: user.userType,
        employeeId: user.employeeId || undefined,
      });
    } catch (error) {
      throw new Error("Refresh token không hợp lệ");
    }
  }

  /**
   * Change Password
   */
  static async changePassword(
    userId: number,
    oldPassword: string,
    newPassword: string
  ) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error("User không tồn tại");
    }

    // Verify old password
    const isValid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isValid) {
      throw new Error("Mật khẩu cũ không đúng");
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });

    return { message: "Đổi mật khẩu thành công" };
  }
}
