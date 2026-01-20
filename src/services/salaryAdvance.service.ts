import prisma from "../config/database";
import { AdvanceStatus } from "@prisma/client";

interface RequestAdvanceData {
  employeeId: number;
  amount: number;
  notes?: string;
}

export class SalaryAdvanceService {
  /**
   * Nhân viên yêu cầu ứng lương
   */
  static async requestAdvance(data: RequestAdvanceData) {
    const { employeeId, amount, notes } = data;

    // Validate employee
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId, deletedAt: null },
    });

    if (!employee || !employee.active) {
      throw new Error("Nhân viên không tồn tại hoặc đã bị vô hiệu hóa");
    }

    // Validate amount
    if (amount <= 0) {
      throw new Error("Số tiền ứng phải lớn hơn 0");
    }

    if (amount > 10000000) {
      throw new Error("Số tiền ứng không được vượt quá 10,000,000đ");
    }

    // Tạo yêu cầu
    const advance = await prisma.salaryAdvance.create({
      data: {
        employeeId,
        amount,
        notes,
        status: "pending",
      },
      include: {
        employee: {
          select: {
            id: true,
            fullName: true,
            phone: true,
          },
        },
      },
    });

    return advance;
  }

  /**
   * Lấy danh sách yêu cầu ứng lương
   */
  static async getAll(params: {
    employeeId?: number;
    status?: AdvanceStatus;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) {
    const {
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

    if (employeeId) {
      where.employeeId = employeeId;
    }

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.requestDate = {};
      if (startDate) {
        where.requestDate.gte = new Date(startDate);
      }
      if (endDate) {
        where.requestDate.lte = new Date(endDate);
      }
    }

    const [advances, total] = await Promise.all([
      prisma.salaryAdvance.findMany({
        where,
        skip,
        take: limit,
        include: {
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
        orderBy: { requestDate: "desc" },
      }),
      prisma.salaryAdvance.count({ where }),
    ]);

    return {
      data: advances,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Nhân viên xem lịch sử ứng lương của mình
   */
  static async getMyAdvances(
    employeeId: number,
    params?: {
      status?: AdvanceStatus;
    }
  ) {
    const where: any = {
      employeeId,
      deletedAt: null,
    };

    if (params?.status) {
      where.status = params.status;
    }

    const advances = await prisma.salaryAdvance.findMany({
      where,
      include: {
        approver: {
          select: {
            id: true,
            username: true,
          },
        },
      },
      orderBy: { requestDate: "desc" },
    });

    return advances;
  }

  /**
   * Admin duyệt yêu cầu ứng lương
   */
  static async approve(id: number, approverId: number) {
    const advance = await prisma.salaryAdvance.findUnique({
      where: { id, deletedAt: null },
      include: {
        employee: true,
      },
    });

    if (!advance) {
      throw new Error("Không tìm thấy yêu cầu ứng lương");
    }

    if (advance.status !== "pending") {
      throw new Error("Chỉ có thể duyệt yêu cầu đang chờ");
    }

    const updated = await prisma.salaryAdvance.update({
      where: { id },
      data: {
        status: "approved",
        approvalDate: new Date(),
        approverId,
      },
      include: {
        employee: {
          select: {
            id: true,
            fullName: true,
          },
        },
        approver: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Admin từ chối yêu cầu ứng lương
   */
  static async reject(id: number, approverId: number) {
    const advance = await prisma.salaryAdvance.findUnique({
      where: { id, deletedAt: null },
    });

    if (!advance) {
      throw new Error("Không tìm thấy yêu cầu ứng lương");
    }

    if (advance.status !== "pending") {
      throw new Error("Chỉ có thể từ chối yêu cầu đang chờ");
    }

    const updated = await prisma.salaryAdvance.update({
      where: { id },
      data: {
        status: "rejected",
        approvalDate: new Date(),
        approverId,
      },
      include: {
        employee: {
          select: {
            id: true,
            fullName: true,
          },
        },
        approver: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Nhân viên hủy yêu cầu
   */
  static async cancel(id: number, employeeId: number) {
    const advance = await prisma.salaryAdvance.findUnique({
      where: { id, deletedAt: null },
    });

    if (!advance) {
      throw new Error("Không tìm thấy yêu cầu ứng lương");
    }

    if (advance.employeeId !== employeeId) {
      throw new Error("Bạn không có quyền hủy yêu cầu này");
    }

    if (advance.status !== "pending") {
      throw new Error("Chỉ có thể hủy yêu cầu đang chờ");
    }

    await prisma.salaryAdvance.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: "Hủy yêu cầu ứng lương thành công" };
  }

  /**
   * Thống kê ứng lương
   */
  static async getStats(params?: {
    employeeId?: number;
    startDate?: string;
    endDate?: string;
  }) {
    const where: any = {
      deletedAt: null,
    };

    if (params?.employeeId) {
      where.employeeId = params.employeeId;
    }

    if (params?.startDate || params?.endDate) {
      where.requestDate = {};
      if (params.startDate) {
        where.requestDate.gte = new Date(params.startDate);
      }
      if (params.endDate) {
        where.requestDate.lte = new Date(params.endDate);
      }
    }

    const [total, pending, approved, rejected, totalAmount, approvedAmount] =
      await Promise.all([
        prisma.salaryAdvance.count({ where }),
        prisma.salaryAdvance.count({ where: { ...where, status: "pending" } }),
        prisma.salaryAdvance.count({ where: { ...where, status: "approved" } }),
        prisma.salaryAdvance.count({ where: { ...where, status: "rejected" } }),
        prisma.salaryAdvance.aggregate({
          where,
          _sum: { amount: true },
        }),
        prisma.salaryAdvance.aggregate({
          where: { ...where, status: "approved" },
          _sum: { amount: true },
        }),
      ]);

    return {
      total,
      pending,
      approved,
      rejected,
      totalAmount: parseFloat((totalAmount._sum.amount || 0).toString()),
      approvedAmount: parseFloat((approvedAmount._sum.amount || 0).toString()),
    };
  }
}
