import prisma from "../config/database";
import { PaginationParams } from "../types";

interface UpdateEmployeeData {
  fullName?: string;
  phone?: string;
  address?: string;
  dob?: string;
  roleId?: number;
  salaryCoefficient?: number;
  active?: boolean;
}

export class EmployeeService {
  /**
   * Lấy danh sách nhân viên (có phân trang)
   */
  static async getAll(
    params: PaginationParams & {
      search?: string;
      roleId?: number;
      active?: boolean;
    }
  ) {
    const { page = 1, limit = 10, search, roleId, active } = params;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      deletedAt: null,
    };

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { phone: { contains: search } },
        { cccd: { contains: search } },
      ];
    }

    if (roleId) {
      where.roleId = roleId;
    }

    if (active !== undefined) {
      where.active = active;
    }

    // Query với pagination
    const [employees, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        skip,
        take: limit,
        include: {
          role: {
            select: {
              id: true,
              name: true,
              baseHourlySalary: true,
            },
          },
          users: {
            select: {
              id: true,
              username: true,
            },
            where: { deletedAt: null },
          },
        },
        orderBy: { id: "desc" },
      }),
      prisma.employee.count({ where }),
    ]);

    return {
      data: employees,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Lấy chi tiết nhân viên
   */
  static async getById(id: number) {
    const employee = await prisma.employee.findUnique({
      where: { id, deletedAt: null },
      include: {
        role: true,
        users: {
          select: {
            id: true,
            username: true,
            userType: true,
          },
          where: { deletedAt: null },
        },
        shiftRegistrations: {
          where: {
            deletedAt: null,
            status: "approved",
          },
          take: 10,
          orderBy: { registrationDate: "desc" },
          include: {
            shift: {
              include: {
                shiftType: true,
              },
            },
          },
        },
      },
    });

    if (!employee) {
      throw new Error("Không tìm thấy nhân viên");
    }

    return employee;
  }

  /**
   * Cập nhật thông tin nhân viên
   */
  static async update(id: number, data: UpdateEmployeeData) {
    // Kiểm tra employee tồn tại
    const existing = await prisma.employee.findUnique({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new Error("Không tìm thấy nhân viên");
    }

    // Update
    const updated = await prisma.employee.update({
      where: { id },
      data: {
        ...data,
        dob: data.dob ? new Date(data.dob) : undefined,
      },
      include: {
        role: true,
      },
    });

    return updated;
  }

  /**
   * Vô hiệu hóa nhân viên (soft delete)
   */
  static async deactivate(id: number) {
    const employee = await prisma.employee.findUnique({
      where: { id, deletedAt: null },
    });

    if (!employee) {
      throw new Error("Không tìm thấy nhân viên");
    }

    await prisma.employee.update({
      where: { id },
      data: { active: false },
    });

    return { message: "Vô hiệu hóa nhân viên thành công" };
  }

  /**
   * Kích hoạt lại nhân viên
   */
  static async activate(id: number) {
    const employee = await prisma.employee.findUnique({
      where: { id, deletedAt: null },
    });

    if (!employee) {
      throw new Error("Không tìm thấy nhân viên");
    }

    await prisma.employee.update({
      where: { id },
      data: { active: true },
    });

    return { message: "Kích hoạt nhân viên thành công" };
  }

  /**
   * Xóa nhân viên (soft delete)
   */
  static async delete(id: number) {
    const employee = await prisma.employee.findUnique({
      where: { id, deletedAt: null },
    });

    if (!employee) {
      throw new Error("Không tìm thấy nhân viên");
    }

    await prisma.$transaction(async (tx) => {
      // Soft delete employee
      await tx.employee.update({
        where: { id },
        data: { deletedAt: new Date() },
      });

      // Soft delete user liên kết
      await tx.user.updateMany({
        where: { employeeId: id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
    });

    return { message: "Xóa nhân viên thành công" };
  }

  /**
   * Thống kê nhân viên
   */
  static async getStats() {
    const [total, active, inactive, byRole] = await Promise.all([
      prisma.employee.count({
        where: { deletedAt: null },
      }),
      prisma.employee.count({
        where: { deletedAt: null, active: true },
      }),
      prisma.employee.count({
        where: { deletedAt: null, active: false },
      }),
      prisma.employee.groupBy({
        by: ["roleId"],
        where: { deletedAt: null },
        _count: true,
      }),
    ]);

    // Lấy tên role
    const roles = await prisma.role.findMany({
      where: { id: { in: byRole.map((r) => r.roleId) } },
      select: { id: true, name: true },
    });

    const roleStats = byRole.map((item) => ({
      roleId: item.roleId,
      roleName: roles.find((r) => r.id === item.roleId)?.name || "Unknown",
      count: item._count,
    }));

    return {
      total,
      active,
      inactive,
      byRole: roleStats,
    };
  }
}
