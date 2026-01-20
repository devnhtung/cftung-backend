import prisma from "../config/database";

interface CreateShiftTypeData {
  name: string;
  startTime: string; // Format: "HH:MM" or "HH:MM:SS"
  endTime: string;
}

interface UpdateShiftTypeData {
  name?: string;
  startTime?: string;
  endTime?: string;
}

export class ShiftTypeService {
  /**
   * Parse time string to Date (chỉ giữ time, date là dummy)
   */
  private static parseTime(timeStr: string): Date {
    const [hours, minutes, seconds = "00"] = timeStr.split(":");
    const date = new Date(
      Date.UTC(
        1970,
        0,
        1,
        parseInt(hours),
        parseInt(minutes),
        parseInt(seconds),
      ),
    );
    return date;
  }

  /**
   * Lấy tất cả loại ca
   */
  static async getAll() {
    const shiftTypes = await prisma.shiftType.findMany({
      where: { deletedAt: null },
      include: {
        _count: {
          select: {
            shifts: {
              where: { deletedAt: null },
            },
            tasks: {
              where: { deletedAt: null },
            },
          },
        },
      },
      orderBy: { startTime: "asc" },
    });

    return shiftTypes.map((st) => ({
      ...st,
      startTime: st.startTime.toISOString().substr(11, 8), // Format: HH:MM:SS
      endTime: st.endTime.toISOString().substr(11, 8),
      shiftCount: st._count.shifts,
      taskCount: st._count.tasks,
      _count: undefined,
    }));
  }

  /**
   * Lấy chi tiết loại ca
   */
  static async getById(id: number) {
    const shiftType = await prisma.shiftType.findUnique({
      where: { id, deletedAt: null },
      include: {
        tasks: {
          where: { deletedAt: null },
          include: {
            role: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        shifts: {
          where: { deletedAt: null },
          take: 10,
          orderBy: { date: "desc" },
        },
      },
    });

    if (!shiftType) {
      throw new Error("Không tìm thấy loại ca");
    }

    return {
      ...shiftType,
      startTime: shiftType.startTime.toISOString().substr(11, 8),
      endTime: shiftType.endTime.toISOString().substr(11, 8),
    };
  }

  /**
   * Tạo loại ca mới
   */
  static async create(data: CreateShiftTypeData) {
    const shiftType = await prisma.shiftType.create({
      data: {
        name: data.name,
        startTime: this.parseTime(data.startTime),
        endTime: this.parseTime(data.endTime),
      },
    });

    return {
      ...shiftType,
      startTime: shiftType.startTime.toISOString().substr(11, 8),
      endTime: shiftType.endTime.toISOString().substr(11, 8),
    };
  }

  /**
   * Cập nhật loại ca
   */
  static async update(id: number, data: UpdateShiftTypeData) {
    const existing = await prisma.shiftType.findUnique({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new Error("Không tìm thấy loại ca");
    }

    const updateData: any = { ...data };
    console.log(updateData);
    if (data.startTime) {
      updateData.startTime = this.parseTime(data.startTime);
    }
    if (data.endTime) {
      updateData.endTime = this.parseTime(data.endTime);
    }

    console.log(updateData);
    const updated = await prisma.shiftType.update({
      where: { id },
      data: updateData,
    });

    return {
      ...updated,
      startTime: updated.startTime.toISOString().substr(11, 8),
      endTime: updated.endTime.toISOString().substr(11, 8),
    };
  }

  /**
   * Xóa loại ca (soft delete)
   */
  static async delete(id: number) {
    const shiftType = await prisma.shiftType.findUnique({
      where: { id, deletedAt: null },
      include: {
        _count: {
          select: {
            shifts: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });

    if (!shiftType) {
      throw new Error("Không tìm thấy loại ca");
    }

    // Không cho xóa nếu còn ca làm việc
    if (shiftType._count.shifts > 0) {
      throw new Error("Không thể xóa loại ca đang có ca làm việc");
    }

    await prisma.shiftType.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: "Xóa loại ca thành công" };
  }
}
