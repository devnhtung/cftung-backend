import prisma from "../config/database";
import { Decimal } from "@prisma/client/runtime/library";

interface GenerateSalaryParams {
  employeeId: number;
  month: number; // 1-12
  year: number;
}

interface UpdateSalaryData {
  bonus?: number;
  penalty?: number;
  notes?: string;
}

export class SalaryService {
  /**
   * Generate lương cho nhân viên trong tháng
   */
  static async generateSalary(params: GenerateSalaryParams) {
    const { employeeId, month, year } = params;

    // Validate employee
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId, deletedAt: null },
      include: {
        role: true,
      },
    });

    if (!employee) {
      throw new Error("Không tìm thấy nhân viên");
    }

    // Tạo monthYear date (ngày đầu tháng)
    const monthYear = new Date(year, month - 1, 1);

    // Kiểm tra đã tạo lương tháng này chưa
    const existing = await prisma.salary.findUnique({
      where: {
        employeeId_monthYear: {
          employeeId,
          monthYear,
        },
        deletedAt: null,
      },
    });

    if (existing) {
      throw new Error("Lương tháng này đã được tạo");
    }

    // Lấy tất cả attendances đã hoàn thành trong tháng
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59); // Last day of month

    const attendances = await prisma.attendance.findMany({
      where: {
        deletedAt: null,
        checkOutTime: { not: null }, // Đã check-out
        actualHours: { not: null },
        shiftRegistration: {
          employeeId,
          deletedAt: null,
          status: "approved",
          shift: {
            date: {
              gte: startDate,
              lte: endDate,
            },
          },
        },
      },
      include: {
        shiftRegistration: {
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

    if (attendances.length === 0) {
      throw new Error("Không có ca làm việc nào hoàn thành trong tháng này");
    }

    // Tính tổng ứng lương trong tháng
    const advances = await prisma.salaryAdvance.findMany({
      where: {
        employeeId,
        status: "approved",
        approvalDate: {
          gte: startDate,
          lte: endDate,
        },
        deletedAt: null,
      },
    });

    const advancesTotal = advances.reduce(
      (sum, adv) => sum + parseFloat(adv.amount.toString()),
      0
    );

    // Tạo salary record với transaction
    const result = await prisma.$transaction(async (tx) => {
      // Tạo salary
      const salary = await tx.salary.create({
        data: {
          employeeId,
          monthYear,
          baseSalary: 0, // Sẽ tính sau
          advancesTotal,
          bonus: 0,
          penalty: 0,
          finalSalary: 0,
          status: "pending",
          detailsGeneratedAt: new Date(),
        },
      });

      // Tạo SalaryShiftDetails cho từng attendance
      let totalBaseSalary = 0;

      for (const attendance of attendances) {
        const actualHours = parseFloat(attendance.actualHours!.toString());
        const baseHourlySalary = parseFloat(
          employee.role.baseHourlySalary.toString()
        );
        const salaryCoefficient = parseFloat(
          employee.salaryCoefficient.toString()
        );

        // Tính lương ca
        const shiftSalary = actualHours * baseHourlySalary * salaryCoefficient;
        totalBaseSalary += shiftSalary;

        // Tính bonus/penalty từ checklist (optional)
        const checklistCompletions = await tx.checklistCompletion.findMany({
          where: {
            shiftRegistrationId: attendance.shiftRegistrationId,
            deletedAt: null,
            managerRating: { not: null },
          },
        });

        // Bonus: nếu avg rating >= 9.0, thưởng 10% lương ca
        let shiftBonus = 0;
        if (checklistCompletions.length > 0) {
          const avgRating =
            checklistCompletions.reduce(
              (sum, c) => sum + parseFloat(c.managerRating!.toString()),
              0
            ) / checklistCompletions.length;

          if (avgRating >= 9.0) {
            shiftBonus = shiftSalary * 0.1; // 10% bonus
          }
        }

        // Tạo shift detail
        await tx.salaryShiftDetail.create({
          data: {
            salaryId: salary.id,
            shiftRegistrationId: attendance.shiftRegistrationId,
            shiftDate: attendance.shiftRegistration.shift.date,
            shiftTypeName: attendance.shiftRegistration.shift.shiftType.name,
            actualHours,
            baseHourlySalary,
            salaryCoefficient,
            shiftSalary,
            bonus: shiftBonus,
            penalty: 0,
          },
        });
      }

      // Tính tổng bonus từ shift details
      const totalShiftBonus = await tx.salaryShiftDetail.aggregate({
        where: { salaryId: salary.id },
        _sum: { bonus: true },
      });

      const finalBonus = parseFloat(
        (totalShiftBonus._sum.bonus || new Decimal(0)).toString()
      );

      // Update salary với base và final
      const finalSalary = totalBaseSalary + finalBonus - advancesTotal;

      const updatedSalary = await tx.salary.update({
        where: { id: salary.id },
        data: {
          baseSalary: totalBaseSalary,
          bonus: finalBonus,
          finalSalary,
        },
        include: {
          employee: {
            select: {
              id: true,
              fullName: true,
              role: {
                select: {
                  name: true,
                },
              },
            },
          },
          shiftDetails: {
            orderBy: { shiftDate: "asc" },
          },
        },
      });

      return updatedSalary;
    });

    return result;
  }

  /**
   * Lấy danh sách lương (có filter, pagination)
   */
  static async getAll(params: {
    employeeId?: number;
    month?: number;
    year?: number;
    status?: "pending" | "paid";
    page?: number;
    limit?: number;
  }) {
    const { employeeId, month, year, status, page = 1, limit = 50 } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
    };

    if (employeeId) {
      where.employeeId = employeeId;
    }

    if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      where.monthYear = {
        gte: startDate,
        lte: endDate,
      };
    } else if (year) {
      const startDate = new Date(year, 0, 1);
      const endDate = new Date(year, 11, 31);
      where.monthYear = {
        gte: startDate,
        lte: endDate,
      };
    }

    if (status) {
      where.status = status;
    }

    const [salaries, total] = await Promise.all([
      prisma.salary.findMany({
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
          _count: {
            select: {
              shiftDetails: true,
            },
          },
        },
        orderBy: [{ monthYear: "desc" }, { employeeId: "asc" }],
      }),
      prisma.salary.count({ where }),
    ]);

    return {
      data: salaries,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Lấy chi tiết lương
   */
  static async getById(id: number) {
    const salary = await prisma.salary.findUnique({
      where: { id, deletedAt: null },
      include: {
        employee: {
          include: {
            role: true,
          },
        },
        shiftDetails: {
          include: {
            shiftRegistration: {
              include: {
                shift: {
                  include: {
                    shiftType: true,
                  },
                },
              },
            },
          },
          orderBy: { shiftDate: "asc" },
        },
      },
    });

    if (!salary) {
      throw new Error("Không tìm thấy bảng lương");
    }

    return salary;
  }

  /**
   * Cập nhật bonus/penalty
   */
  static async updateSalary(id: number, data: UpdateSalaryData) {
    const existing = await prisma.salary.findUnique({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new Error("Không tìm thấy bảng lương");
    }

    if (existing.status === "paid") {
      throw new Error("Không thể sửa lương đã thanh toán");
    }

    // Tính lại finalSalary
    const bonus = data.bonus ?? parseFloat(existing.bonus.toString());
    const penalty = data.penalty ?? parseFloat(existing.penalty.toString());
    const baseSalary = parseFloat(existing.baseSalary.toString());
    const advancesTotal = parseFloat(existing.advancesTotal.toString());

    const finalSalary = baseSalary + bonus - penalty - advancesTotal;

    const updated = await prisma.salary.update({
      where: { id },
      data: {
        bonus,
        penalty,
        finalSalary,
        notes: data.notes,
      },
      include: {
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
   * Đánh dấu đã thanh toán
   */
  static async markAsPaid(id: number) {
    const salary = await prisma.salary.findUnique({
      where: { id, deletedAt: null },
    });

    if (!salary) {
      throw new Error("Không tìm thấy bảng lương");
    }

    if (salary.status === "paid") {
      throw new Error("Lương đã được thanh toán");
    }

    const updated = await prisma.salary.update({
      where: { id },
      data: {
        status: "paid",
        paymentDate: new Date(),
      },
      include: {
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
   * Xóa bảng lương (soft delete)
   */
  static async delete(id: number) {
    const salary = await prisma.salary.findUnique({
      where: { id, deletedAt: null },
    });

    if (!salary) {
      throw new Error("Không tìm thấy bảng lương");
    }

    if (salary.status === "paid") {
      throw new Error("Không thể xóa lương đã thanh toán");
    }

    await prisma.salary.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: "Xóa bảng lương thành công" };
  }

  /**
   * Lấy lương của nhân viên (cho employee)
   */
  static async getMySalaries(
    employeeId: number,
    params?: {
      year?: number;
      status?: "pending" | "paid";
    }
  ) {
    const where: any = {
      employeeId,
      deletedAt: null,
    };

    if (params?.year) {
      const startDate = new Date(params.year, 0, 1);
      const endDate = new Date(params.year, 11, 31);
      where.monthYear = {
        gte: startDate,
        lte: endDate,
      };
    }

    if (params?.status) {
      where.status = params.status;
    }

    const salaries = await prisma.salary.findMany({
      where,
      include: {
        _count: {
          select: {
            shiftDetails: true,
          },
        },
      },
      orderBy: { monthYear: "desc" },
    });

    return salaries;
  }

  /**
   * Thống kê lương
   */
  static async getStats(params?: { employeeId?: number; year?: number }) {
    const where: any = {
      deletedAt: null,
    };

    if (params?.employeeId) {
      where.employeeId = params.employeeId;
    }

    if (params?.year) {
      const startDate = new Date(params.year, 0, 1);
      const endDate = new Date(params.year, 11, 31);
      where.monthYear = {
        gte: startDate,
        lte: endDate,
      };
    }

    const [totalSalaries, totalPaid, totalPending, aggregates] =
      await Promise.all([
        prisma.salary.count({ where }),
        prisma.salary.count({ where: { ...where, status: "paid" } }),
        prisma.salary.count({ where: { ...where, status: "pending" } }),
        prisma.salary.aggregate({
          where,
          _sum: {
            baseSalary: true,
            bonus: true,
            penalty: true,
            advancesTotal: true,
            finalSalary: true,
          },
        }),
      ]);

    return {
      totalSalaries,
      totalPaid,
      totalPending,
      totalBaseSalary: parseFloat((aggregates._sum.baseSalary || 0).toString()),
      totalBonus: parseFloat((aggregates._sum.bonus || 0).toString()),
      totalPenalty: parseFloat((aggregates._sum.penalty || 0).toString()),
      totalAdvances: parseFloat(
        (aggregates._sum.advancesTotal || 0).toString()
      ),
      totalFinalSalary: parseFloat(
        (aggregates._sum.finalSalary || 0).toString()
      ),
    };
  }
}
