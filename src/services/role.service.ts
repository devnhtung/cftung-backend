import prisma from "../config/database";

interface CreateRoleData {
  name: string;
  description?: string;
  baseHourlySalary: number;
}

interface UpdateRoleData {
  name?: string;
  description?: string;
  baseHourlySalary?: number;
}

export class RoleService {
  /**
   * Lấy tất cả vai trò
   */
  static async getAll() {
    const roles = await prisma.role.findMany({
      where: { deletedAt: null },
      include: {
        _count: {
          select: {
            employees: {
              where: { deletedAt: null },
            },
          },
        },
      },
      orderBy: { id: "asc" },
    });

    return roles.map((role) => ({
      ...role,
      employeeCount: role._count.employees,
      _count: undefined,
    }));
  }

  /**
   * Lấy chi tiết vai trò
   */
  static async getById(id: number) {
    const role = await prisma.role.findUnique({
      where: { id, deletedAt: null },
      include: {
        employees: {
          where: { deletedAt: null },
          select: {
            id: true,
            fullName: true,
            phone: true,
            active: true,
          },
        },
        tasks: {
          where: { deletedAt: null },
          include: {
            shiftType: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!role) {
      throw new Error("Không tìm thấy vai trò");
    }

    return role;
  }

  /**
   * Tạo vai trò mới
   */
  static async create(data: CreateRoleData) {
    // Validate
    if (data.baseHourlySalary <= 0) {
      throw new Error("Lương cơ bản phải lớn hơn 0");
    }

    const role = await prisma.role.create({
      data,
    });

    return role;
  }

  /**
   * Cập nhật vai trò
   */
  static async update(id: number, data: UpdateRoleData) {
    const existing = await prisma.role.findUnique({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new Error("Không tìm thấy vai trò");
    }

    if (data.baseHourlySalary !== undefined && data.baseHourlySalary <= 0) {
      throw new Error("Lương cơ bản phải lớn hơn 0");
    }

    const updated = await prisma.role.update({
      where: { id },
      data,
    });

    return updated;
  }

  /**
   * Xóa vai trò (soft delete)
   */
  static async delete(id: number) {
    const role = await prisma.role.findUnique({
      where: { id, deletedAt: null },
      include: {
        _count: {
          select: {
            employees: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });

    if (!role) {
      throw new Error("Không tìm thấy vai trò");
    }

    // Không cho xóa nếu còn nhân viên
    if (role._count.employees > 0) {
      throw new Error("Không thể xóa vai trò đang có nhân viên");
    }

    await prisma.role.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: "Xóa vai trò thành công" };
  }
}
