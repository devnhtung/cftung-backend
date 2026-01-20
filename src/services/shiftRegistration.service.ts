import prisma from "../config/database";
import { RegistrationStatus } from "@prisma/client";
import { ChecklistCompletionService } from "./checklistCompletion.service";

interface RegisterShiftData {
  shiftId: number;
  employeeId: number;
}

export class ShiftRegistrationService {
  /**
   * Nhân viên đăng ký ca
   */
  static async register(data: RegisterShiftData) {
    const { shiftId, employeeId } = data;

    // Kiểm tra shift tồn tại
    const shift = await prisma.shift.findUnique({
      where: { id: shiftId, deletedAt: null },
      include: { shiftType: true },
    });

    if (!shift) {
      throw new Error("Ca làm việc không tồn tại");
    }

    // Kiểm tra ca đã qua chưa
    if (shift.date < new Date()) {
      throw new Error("Không thể đăng ký ca đã qua");
    }

    // Kiểm tra employee tồn tại và active
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId, deletedAt: null },
    });

    if (!employee || !employee.active) {
      throw new Error("Nhân viên không tồn tại hoặc đã bị vô hiệu hóa");
    }

    // Kiểm tra đã đăng ký chưa
    const existing = await prisma.shiftRegistration.findFirst({
      where: {
        shiftId,
        employeeId,
        deletedAt: null,
        status: { not: "rejected" }, // Cho phép đăng ký lại nếu bị từ chối
      },
    });

    if (existing) {
      throw new Error("Bạn đã đăng ký ca này rồi");
    }

    // Kiểm tra trùng ca (cùng ngày, cùng thời gian)
    const conflictRegistration = await prisma.shiftRegistration.findFirst({
      where: {
        employeeId,
        deletedAt: null,
        status: { in: ["pending", "approved"] },
        shift: {
          date: shift.date,
          shiftType: {
            // Kiểm tra overlap thời gian
            OR: [
              {
                startTime: {
                  lte: shift.shiftType.endTime,
                },
                endTime: {
                  gte: shift.shiftType.startTime,
                },
              },
            ],
          },
        },
      },
    });

    if (conflictRegistration) {
      throw new Error("Bạn đã đăng ký ca trùng thời gian trong ngày này");
    }

    // Tạo đăng ký
    const registration = await prisma.shiftRegistration.create({
      data: {
        shiftId,
        employeeId,
        status: "pending",
      },
      include: {
        shift: {
          include: {
            shiftType: true,
          },
        },
        employee: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });

    return registration;
  }

  /**
   * Lấy danh sách đăng ký (cho admin)
   */
  static async getAll(params: {
    status?: RegistrationStatus;
    employeeId?: number;
    shiftId?: number;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) {
    const {
      status,
      employeeId,
      shiftId,
      startDate,
      endDate,
      page = 1,
      limit = 50,
    } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
    };

    if (status) {
      where.status = status;
    }

    if (employeeId) {
      where.employeeId = employeeId;
    }

    if (shiftId) {
      where.shiftId = shiftId;
    }

    if (startDate || endDate) {
      where.shift = {
        date: {},
      };
      if (startDate) {
        where.shift.date.gte = new Date(startDate);
      }
      if (endDate) {
        where.shift.date.lte = new Date(endDate);
      }
    }

    const [registrations, total] = await Promise.all([
      prisma.shiftRegistration.findMany({
        where,
        skip,
        take: limit,
        include: {
          shift: {
            include: {
              shiftType: true,
            },
          },
          employee: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              role: {
                select: {
                  name: true,
                },
              },
            },
          },
          approver: {
            select: {
              id: true,
              username: true,
            },
          },
        },
        orderBy: { registrationDate: "desc" },
      }),
      prisma.shiftRegistration.count({ where }),
    ]);

    return {
      data: registrations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Lấy lịch đăng ký của nhân viên
   */
  static async getMyRegistrations(
    employeeId: number,
    params: {
      status?: RegistrationStatus;
      startDate?: string;
      endDate?: string;
    }
  ) {
    const { status, startDate, endDate } = params;

    const where: any = {
      employeeId,
      deletedAt: null,
    };

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.shift = {
        date: {},
      };
      if (startDate) {
        where.shift.date.gte = new Date(startDate);
      }
      if (endDate) {
        where.shift.date.lte = new Date(endDate);
      }
    }

    const registrations = await prisma.shiftRegistration.findMany({
      where,
      include: {
        shift: {
          include: {
            shiftType: true,
          },
        },
        attendances: {
          select: {
            id: true,
            checkInTime: true,
            checkOutTime: true,
            actualHours: true,
            verified: true,
          },
        },
      },
      orderBy: [{ shift: { date: "asc" } }],
    });

    return registrations;
  }

  /**
   * Admin duyệt đăng ký
   */
  static async approve(id: number, approverId: number) {
    const registration = await prisma.shiftRegistration.findUnique({
      where: { id, deletedAt: null },
      include: {
        shift: true,
        employee: true,
      },
    });

    if (!registration) {
      throw new Error("Không tìm thấy đăng ký");
    }

    if (registration.status !== "pending") {
      throw new Error("Chỉ có thể duyệt đăng ký đang chờ");
    }

    // Kiểm tra ca đã qua chưa
    if (registration.shift.date < new Date()) {
      throw new Error("Không thể duyệt ca đã qua");
    }

    const updated = await prisma.shiftRegistration.update({
      where: { id },
      data: {
        status: "approved",
        approvalDate: new Date(),
        approverId,
      },
      include: {
        shift: {
          include: {
            shiftType: true,
          },
        },
        employee: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });

    // Tự động tạo checklist khi approve
    try {
      await ChecklistCompletionService.initializeChecklistForShift(id);
    } catch (error) {
      console.warn("Failed to initialize checklist:", error);
      // Không throw error để không block approve process
    }

    return updated;
  }

  /**
   * Admin từ chối đăng ký
   */
  static async reject(id: number, approverId: number) {
    const registration = await prisma.shiftRegistration.findUnique({
      where: { id, deletedAt: null },
    });

    if (!registration) {
      throw new Error("Không tìm thấy đăng ký");
    }

    if (registration.status !== "pending") {
      throw new Error("Chỉ có thể từ chối đăng ký đang chờ");
    }

    const updated = await prisma.shiftRegistration.update({
      where: { id },
      data: {
        status: "rejected",
        approvalDate: new Date(),
        approverId,
      },
      include: {
        shift: {
          include: {
            shiftType: true,
          },
        },
        employee: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Hủy đăng ký (nhân viên hoặc admin)
   */
  static async cancel(id: number, userId: number, isAdmin: boolean) {
    const registration = await prisma.shiftRegistration.findUnique({
      where: { id, deletedAt: null },
      include: {
        shift: true,
        employee: {
          include: {
            users: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });

    if (!registration) {
      throw new Error("Không tìm thấy đăng ký");
    }

    // Nếu không phải admin, kiểm tra quyền sở hữu
    if (!isAdmin) {
      const userEmployee = registration.employee.users.find(
        (u) => u.id === userId
      );
      if (!userEmployee) {
        throw new Error("Bạn không có quyền hủy đăng ký này");
      }
    }

    // Kiểm tra ca đã qua chưa
    if (registration.shift.date < new Date()) {
      throw new Error("Không thể hủy ca đã qua");
    }

    // Không cho hủy nếu đã approved và có attendance
    if (registration.status === "approved") {
      const hasAttendance = await prisma.attendance.findFirst({
        where: {
          shiftRegistrationId: id,
          deletedAt: null,
        },
      });

      if (hasAttendance) {
        throw new Error("Không thể hủy ca đã chấm công");
      }
    }

    await prisma.shiftRegistration.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: "Hủy đăng ký thành công" };
  }

  /**
   * Thống kê đăng ký
   */
  static async getStats(params?: { employeeId?: number }) {
    const where: any = {
      deletedAt: null,
    };

    if (params?.employeeId) {
      where.employeeId = params.employeeId;
    }

    const [total, pending, approved, rejected] = await Promise.all([
      prisma.shiftRegistration.count({ where }),
      prisma.shiftRegistration.count({
        where: { ...where, status: "pending" },
      }),
      prisma.shiftRegistration.count({
        where: { ...where, status: "approved" },
      }),
      prisma.shiftRegistration.count({
        where: { ...where, status: "rejected" },
      }),
    ]);

    return {
      total,
      pending,
      approved,
      rejected,
    };
  }
}
