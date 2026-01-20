import prisma from "../config/database";

interface CreateShiftData {
  date: string;
  shiftTypeId: number;
  notes?: string;
}

interface CreateBulkShiftsData {
  startDate: string;
  endDate: string;
  shiftTypeIds: number[];
}

export class ShiftService {
  /**
   * Lấy danh sách ca làm việc (có filter)
   */
  static async getAll(params: {
    startDate?: string;
    endDate?: string;
    shiftTypeId?: number;
    page?: number;
    limit?: number;
  }) {
    const { startDate, endDate, shiftTypeId, page = 1, limit = 50 } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
    };

    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    } else if (startDate) {
      where.date = {
        gte: new Date(startDate),
      };
    } else if (endDate) {
      where.date = {
        lte: new Date(endDate),
      };
    }

    if (shiftTypeId) {
      where.shiftTypeId = shiftTypeId;
    }

    const [shifts, total] = await Promise.all([
      prisma.shift.findMany({
        where,
        skip,
        take: limit,
        include: {
          shiftType: true,
          registrations: {
            where: { deletedAt: null },
            include: {
              employee: {
                select: {
                  id: true,
                  fullName: true,
                  phone: true,
                },
              },
            },
          },
        },
        orderBy: [{ date: "asc" }, { shiftType: { startTime: "asc" } }],
      }),
      prisma.shift.count({ where }),
    ]);

    return {
      data: shifts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Lấy chi tiết ca làm việc
   */
  static async getById(id: number) {
    const shift = await prisma.shift.findUnique({
      where: { id, deletedAt: null },
      include: {
        shiftType: true,
        registrations: {
          where: { deletedAt: null },
          include: {
            employee: {
              select: {
                id: true,
                fullName: true,
                phone: true,
                role: {
                  select: {
                    id: true,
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
          orderBy: { registrationDate: "asc" },
        },
      },
    });

    if (!shift) {
      throw new Error("Không tìm thấy ca làm việc");
    }

    return shift;
  }

  /**
   * Tạo ca làm việc đơn
   */
  static async create(data: CreateShiftData) {
    // Kiểm tra shift type tồn tại
    const shiftType = await prisma.shiftType.findUnique({
      where: { id: data.shiftTypeId, deletedAt: null },
    });

    if (!shiftType) {
      throw new Error("Loại ca không tồn tại");
    }

    // Kiểm tra trùng lặp
    const existing = await prisma.shift.findFirst({
      where: {
        date: new Date(data.date),
        shiftTypeId: data.shiftTypeId,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new Error("Ca làm việc này đã tồn tại");
    }

    const shift = await prisma.shift.create({
      data: {
        date: new Date(data.date),
        shiftTypeId: data.shiftTypeId,
        notes: data.notes,
      },
      include: {
        shiftType: true,
      },
    });

    return shift;
  }

  /**
   * Tạo ca làm việc hàng loạt (theo tuần/tháng)
   */
  static async createBulk(data: CreateBulkShiftsData) {
    const { startDate, endDate, shiftTypeIds } = data;

    // Validate shift types
    const shiftTypes = await prisma.shiftType.findMany({
      where: {
        id: { in: shiftTypeIds },
        deletedAt: null,
      },
    });

    if (shiftTypes.length !== shiftTypeIds.length) {
      throw new Error("Một số loại ca không tồn tại");
    }

    // Generate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    const dates: Date[] = [];

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      dates.push(new Date(d));
    }

    // Lấy shifts đã tồn tại
    const existingShifts = await prisma.shift.findMany({
      where: {
        date: { in: dates },
        shiftTypeId: { in: shiftTypeIds },
        deletedAt: null,
      },
      select: {
        date: true,
        shiftTypeId: true,
      },
    });

    const existingSet = new Set(
      existingShifts.map((s) => `${s.date.toISOString()}-${s.shiftTypeId}`)
    );

    // Tạo shifts mới
    const shiftsToCreate = [];
    for (const date of dates) {
      for (const shiftTypeId of shiftTypeIds) {
        const key = `${date.toISOString()}-${shiftTypeId}`;
        if (!existingSet.has(key)) {
          shiftsToCreate.push({
            date,
            shiftTypeId,
          });
        }
      }
    }

    if (shiftsToCreate.length === 0) {
      return { created: 0, message: "Tất cả ca đã tồn tại" };
    }

    await prisma.shift.createMany({
      data: shiftsToCreate,
    });

    return {
      created: shiftsToCreate.length,
      message: `Tạo thành công ${shiftsToCreate.length} ca làm việc`,
    };
  }

  /**
   * Cập nhật ca làm việc
   */
  static async update(id: number, data: { notes?: string }) {
    const existing = await prisma.shift.findUnique({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new Error("Không tìm thấy ca làm việc");
    }

    const updated = await prisma.shift.update({
      where: { id },
      data,
      include: {
        shiftType: true,
      },
    });

    return updated;
  }

  /**
   * Xóa ca làm việc (soft delete)
   */
  static async delete(id: number) {
    const shift = await prisma.shift.findUnique({
      where: { id, deletedAt: null },
      include: {
        _count: {
          select: {
            registrations: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });

    if (!shift) {
      throw new Error("Không tìm thấy ca làm việc");
    }

    // Kiểm tra có đăng ký không
    if (shift._count.registrations > 0) {
      throw new Error("Không thể xóa ca đã có người đăng ký");
    }

    await prisma.shift.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: "Xóa ca làm việc thành công" };
  }

  /**
   * Lấy lịch làm việc theo tuần (calendar view)
   */
  static async getWeekSchedule(startDate: string) {
    const start = new Date(startDate);
    const end = new Date(start);
    end.setDate(end.getDate() + 6); // 7 days

    const shifts = await prisma.shift.findMany({
      where: {
        date: {
          gte: start,
          lte: end,
        },
        deletedAt: null,
      },
      include: {
        shiftType: true,
        registrations: {
          where: {
            deletedAt: null,
            status: { in: ["approved", "pending"] },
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
          },
        },
      },
      orderBy: [{ date: "asc" }, { shiftType: { startTime: "asc" } }],
    });

    // Group by date
    const schedule: any = {};
    shifts.forEach((shift) => {
      const dateKey = shift.date.toISOString().split("T")[0];
      if (!schedule[dateKey]) {
        schedule[dateKey] = [];
      }
      schedule[dateKey].push(shift);
    });

    return schedule;
  }
}
