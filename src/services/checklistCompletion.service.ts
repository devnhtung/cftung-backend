import prisma from "../config/database";
import { CompletionStatus } from "@prisma/client";

interface UpdateCompletionData {
  status?: CompletionStatus;
  notes?: string;
  completionImageUrl?: string;
}

interface ManagerReviewData {
  managerRating?: number;
  managerNotes?: string;
}

export class ChecklistCompletionService {
  /**
   * Tạo checklist khi ca được approved
   * Được gọi tự động sau khi approve shift registration
   */
  static async initializeChecklistForShift(shiftRegistrationId: number) {
    // Lấy thông tin shift registration
    const registration = await prisma.shiftRegistration.findUnique({
      where: { id: shiftRegistrationId },
      include: {
        employee: {
          select: {
            id: true,
            roleId: true,
          },
        },
        shift: {
          include: {
            shiftType: true,
          },
        },
      },
    });

    if (!registration) {
      throw new Error("Không tìm thấy đăng ký ca");
    }

    // Lấy tasks cho employee (dựa vào role và shift type)
    const tasks = await prisma.task.findMany({
      where: {
        deletedAt: null,
        shiftTypeId: registration.shift.shiftTypeId,
        OR: [
          { roleId: registration.employee.roleId },
          { roleId: null }, // Common tasks
        ],
      },
    });

    if (tasks.length === 0) {
      return { created: 0, message: "Không có công việc cho ca này" };
    }

    // Tạo checklist completions
    const completions = tasks.map((task) => ({
      shiftRegistrationId,
      taskId: task.id,
      completedBy: registration.employee.id,
      status: "in_progress" as CompletionStatus,
    }));

    await prisma.checklistCompletion.createMany({
      data: completions,
      skipDuplicates: true,
    });

    return {
      created: completions.length,
      message: `Tạo checklist với ${completions.length} công việc`,
    };
  }

  /**
   * Lấy checklist của một ca (cho nhân viên)
   */
  static async getChecklistForShift(
    shiftRegistrationId: number,
    employeeId: number
  ) {
    // Verify ownership
    const registration = await prisma.shiftRegistration.findUnique({
      where: { id: shiftRegistrationId, deletedAt: null },
      include: {
        shift: {
          include: {
            shiftType: true,
          },
        },
      },
    });

    if (!registration) {
      throw new Error("Không tìm thấy ca làm việc");
    }

    if (registration.employeeId !== employeeId) {
      throw new Error("Bạn không có quyền xem checklist ca này");
    }

    // Lấy checklist
    const checklist = await prisma.checklistCompletion.findMany({
      where: {
        shiftRegistrationId,
        deletedAt: null,
      },
      include: {
        task: {
          include: {
            role: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: [{ task: { isMandatory: "desc" } }, { id: "asc" }],
    });

    // Tính progress
    const total = checklist.length;
    const completed = checklist.filter((c) => c.status === "completed").length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      shift: registration.shift,
      checklist,
      progress: {
        total,
        completed,
        percentage: progress,
      },
    };
  }

  /**
   * Nhân viên cập nhật trạng thái công việc
   */
  static async updateCompletion(
    id: number,
    employeeId: number,
    data: UpdateCompletionData
  ) {
    const completion = await prisma.checklistCompletion.findUnique({
      where: { id, deletedAt: null },
      include: {
        shiftRegistration: {
          include: {
            employee: true,
          },
        },
        task: true,
      },
    });

    if (!completion) {
      throw new Error("Không tìm thấy công việc");
    }

    // Verify ownership
    if (completion.shiftRegistration.employeeId !== employeeId) {
      throw new Error("Bạn không có quyền cập nhật công việc này");
    }

    // Update
    const updated = await prisma.checklistCompletion.update({
      where: { id },
      data: {
        ...data,
        completionTime:
          data.status === "completed" ? new Date() : completion.completionTime,
      },
      include: {
        task: true,
      },
    });

    return updated;
  }

  /**
   * Quản lý đánh giá công việc
   */
  static async managerReview(id: number, reviewData: ManagerReviewData) {
    const completion = await prisma.checklistCompletion.findUnique({
      where: { id, deletedAt: null },
      include: {
        task: true,
        shiftRegistration: {
          include: {
            employee: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
        },
      },
    });

    if (!completion) {
      throw new Error("Không tìm thấy công việc");
    }

    // Validate rating
    if (
      reviewData.managerRating !== undefined &&
      (reviewData.managerRating < 1 || reviewData.managerRating > 10)
    ) {
      throw new Error("Điểm đánh giá phải từ 1.0 đến 10.0");
    }

    const updated = await prisma.checklistCompletion.update({
      where: { id },
      data: reviewData,
      include: {
        task: true,
        shiftRegistration: {
          include: {
            employee: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
        },
      },
    });

    return updated;
  }

  /**
   * Lấy tất cả checklist completions (admin)
   */
  static async getAll(params: {
    shiftRegistrationId?: number;
    employeeId?: number;
    status?: CompletionStatus;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) {
    const {
      shiftRegistrationId,
      employeeId,
      status,
      startDate,
      endDate,
      page = 1,
      limit = 50,
    } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
    };

    if (shiftRegistrationId) {
      where.shiftRegistrationId = shiftRegistrationId;
    }

    if (status) {
      where.status = status;
    }

    if (employeeId || startDate || endDate) {
      where.shiftRegistration = {};
      if (employeeId) {
        where.shiftRegistration.employeeId = employeeId;
      }
      if (startDate || endDate) {
        where.shiftRegistration.shift = {
          date: {},
        };
        if (startDate) {
          where.shiftRegistration.shift.date.gte = new Date(startDate);
        }
        if (endDate) {
          where.shiftRegistration.shift.date.lte = new Date(endDate);
        }
      }
    }

    const [completions, total] = await Promise.all([
      prisma.checklistCompletion.findMany({
        where,
        skip,
        take: limit,
        include: {
          task: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          shiftRegistration: {
            include: {
              employee: {
                select: {
                  id: true,
                  fullName: true,
                },
              },
              shift: {
                include: {
                  shiftType: true,
                },
              },
            },
          },
        },
        orderBy: { completionTime: "desc" },
      }),
      prisma.checklistCompletion.count({ where }),
    ]);

    return {
      data: completions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Thống kê hiệu suất nhân viên
   */
  static async getPerformanceStats(
    employeeId: number,
    params?: {
      startDate?: string;
      endDate?: string;
    }
  ) {
    const where: any = {
      deletedAt: null,
      shiftRegistration: {
        employeeId,
      },
    };

    if (params?.startDate || params?.endDate) {
      where.shiftRegistration.shift = {
        date: {},
      };
      if (params.startDate) {
        where.shiftRegistration.shift.date.gte = new Date(params.startDate);
      }
      if (params.endDate) {
        where.shiftRegistration.shift.date.lte = new Date(params.endDate);
      }
    }

    const [total, completed, inProgress, redo, unable, avgRating] =
      await Promise.all([
        prisma.checklistCompletion.count({ where }),
        prisma.checklistCompletion.count({
          where: { ...where, status: "completed" },
        }),
        prisma.checklistCompletion.count({
          where: { ...where, status: "in_progress" },
        }),
        prisma.checklistCompletion.count({
          where: { ...where, status: "redo" },
        }),
        prisma.checklistCompletion.count({
          where: { ...where, status: "unable" },
        }),
        prisma.checklistCompletion.aggregate({
          where: {
            ...where,
            managerRating: { not: null },
          },
          _avg: {
            managerRating: true,
          },
        }),
      ]);

    const completionRate =
      total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      total,
      completed,
      inProgress,
      redo,
      unable,
      completionRate,
      averageRating: avgRating._avg.managerRating
        ? parseFloat(avgRating._avg.managerRating.toFixed(1))
        : null,
    };
  }

  /**
   * Xóa completion (soft delete)
   */
  static async delete(id: number) {
    const completion = await prisma.checklistCompletion.findUnique({
      where: { id, deletedAt: null },
    });

    if (!completion) {
      throw new Error("Không tìm thấy công việc");
    }

    await prisma.checklistCompletion.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: "Xóa công việc thành công" };
  }
}
