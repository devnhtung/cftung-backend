import prisma from "../config/database";

interface CreateTaskData {
  roleId?: number; // null = common task
  shiftTypeId: number;
  description: string;
  isMandatory?: boolean;
}

interface UpdateTaskData {
  roleId?: number;
  shiftTypeId?: number;
  description?: string;
  isMandatory?: boolean;
}

export class TaskService {
  /**
   * Lấy tất cả tasks (có filter)
   */
  static async getAll(params?: {
    roleId?: number;
    shiftTypeId?: number;
    isMandatory?: boolean;
  }) {
    const where: any = {
      deletedAt: null,
    };

    if (params?.roleId !== undefined) {
      // Nếu roleId = 0, lấy common tasks (roleId = null)
      where.roleId = params.roleId === 0 ? null : params.roleId;
    }

    if (params?.shiftTypeId) {
      where.shiftTypeId = params.shiftTypeId;
    }

    if (params?.isMandatory !== undefined) {
      where.isMandatory = params.isMandatory;
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        role: {
          select: {
            id: true,
            name: true,
          },
        },
        shiftType: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: [
        { shiftTypeId: "asc" },
        { roleId: "asc" },
        { isMandatory: "desc" },
      ],
    });

    return tasks;
  }

  /**
   * Lấy tasks cho nhân viên cụ thể (theo role và shift type)
   */
  static async getForEmployee(employeeId: number, shiftTypeId: number) {
    // Lấy role của employee
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId, deletedAt: null },
      select: { roleId: true },
    });

    if (!employee) {
      throw new Error("Không tìm thấy nhân viên");
    }

    // Lấy tasks: thuộc role của employee HOẶC common tasks (roleId = null)
    const tasks = await prisma.task.findMany({
      where: {
        deletedAt: null,
        shiftTypeId,
        OR: [
          { roleId: employee.roleId },
          { roleId: null }, // Common tasks
        ],
      },
      include: {
        role: {
          select: {
            id: true,
            name: true,
          },
        },
        shiftType: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: [{ isMandatory: "desc" }, { id: "asc" }],
    });

    return tasks;
  }

  /**
   * Lấy chi tiết task
   */
  static async getById(id: number) {
    const task = await prisma.task.findUnique({
      where: { id, deletedAt: null },
      include: {
        role: true,
        shiftType: true,
        checklistCompletions: {
          where: { deletedAt: null },
          take: 10,
          orderBy: { completionTime: "desc" },
          include: {
            shiftRegistration: {
              include: {
                employee: {
                  select: {
                    id: true,
                    fullName: true,
                  },
                },
                shift: {
                  select: {
                    date: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!task) {
      throw new Error("Không tìm thấy công việc");
    }

    return task;
  }

  /**
   * Tạo task mới
   */
  static async create(data: CreateTaskData) {
    // Validate shift type tồn tại
    const shiftType = await prisma.shiftType.findUnique({
      where: { id: data.shiftTypeId, deletedAt: null },
    });

    if (!shiftType) {
      throw new Error("Loại ca không tồn tại");
    }

    // Validate role nếu có
    if (data.roleId) {
      const role = await prisma.role.findUnique({
        where: { id: data.roleId, deletedAt: null },
      });

      if (!role) {
        throw new Error("Vai trò không tồn tại");
      }
    }

    const task = await prisma.task.create({
      data: {
        roleId: data.roleId || null,
        shiftTypeId: data.shiftTypeId,
        description: data.description,
        isMandatory: data.isMandatory ?? true,
      },
      include: {
        role: true,
        shiftType: true,
      },
    });

    return task;
  }

  /**
   * Cập nhật task
   */
  static async update(id: number, data: UpdateTaskData) {
    const existing = await prisma.task.findUnique({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new Error("Không tìm thấy công việc");
    }

    // Validate nếu update shiftTypeId
    if (data.shiftTypeId) {
      const shiftType = await prisma.shiftType.findUnique({
        where: { id: data.shiftTypeId, deletedAt: null },
      });
      if (!shiftType) {
        throw new Error("Loại ca không tồn tại");
      }
    }

    // Validate nếu update roleId
    if (data.roleId !== undefined && data.roleId !== null) {
      const role = await prisma.role.findUnique({
        where: { id: data.roleId, deletedAt: null },
      });
      if (!role) {
        throw new Error("Vai trò không tồn tại");
      }
    }

    const updated = await prisma.task.update({
      where: { id },
      data: {
        ...data,
        roleId: data.roleId === undefined ? undefined : data.roleId || null,
      },
      include: {
        role: true,
        shiftType: true,
      },
    });

    return updated;
  }

  /**
   * Xóa task (soft delete)
   */
  static async delete(id: number) {
    const task = await prisma.task.findUnique({
      where: { id, deletedAt: null },
    });

    if (!task) {
      throw new Error("Không tìm thấy công việc");
    }

    await prisma.task.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: "Xóa công việc thành công" };
  }

  /**
   * Duplicate tasks từ loại ca này sang loại ca khác
   */
  static async duplicateTasks(fromShiftTypeId: number, toShiftTypeId: number) {
    // Validate shift types
    const [fromShiftType, toShiftType] = await Promise.all([
      prisma.shiftType.findUnique({
        where: { id: fromShiftTypeId, deletedAt: null },
      }),
      prisma.shiftType.findUnique({
        where: { id: toShiftTypeId, deletedAt: null },
      }),
    ]);

    if (!fromShiftType || !toShiftType) {
      throw new Error("Loại ca không tồn tại");
    }

    // Lấy tasks từ shift type nguồn
    const sourceTasks = await prisma.task.findMany({
      where: {
        shiftTypeId: fromShiftTypeId,
        deletedAt: null,
      },
    });

    if (sourceTasks.length === 0) {
      return { created: 0, message: "Không có công việc để sao chép" };
    }

    // Tạo tasks mới
    const tasksToCreate = sourceTasks.map((task) => ({
      roleId: task.roleId,
      shiftTypeId: toShiftTypeId,
      description: task.description,
      isMandatory: task.isMandatory,
    }));

    await prisma.task.createMany({
      data: tasksToCreate,
      skipDuplicates: true,
    });

    return {
      created: tasksToCreate.length,
      message: `Sao chép thành công ${tasksToCreate.length} công việc`,
    };
  }
}
