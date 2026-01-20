import prisma from "../config/database";
import {
  validateLocation,
  getDistanceFromShop,
  isValidCoordinates,
} from "../utils/gps";
import { generateCheckInQR, parseQRCode } from "../utils/qrcode";

interface CheckInData {
  shiftRegistrationId: number;
  employeeId: number;
  latitude: number;
  longitude: number;
  qrData?: string; // Optional QR verification
}

interface CheckOutData {
  attendanceId: number;
  employeeId: number;
  latitude: number;
  longitude: number;
}

export class AttendanceService {
  /**
   * Check-in
   */
  static async checkIn(data: CheckInData) {
    const { shiftRegistrationId, employeeId, latitude, longitude, qrData } =
      data;

    // Validate coordinates format
    if (!isValidCoordinates(latitude, longitude)) {
      throw new Error("Tọa độ GPS không hợp lệ");
    }

    // Verify QR code nếu có
    if (qrData) {
      const parsedQR = parseQRCode(qrData);
      if (!parsedQR) {
        throw new Error("QR code không hợp lệ");
      }
      if (parsedQR.shiftRegistrationId !== shiftRegistrationId) {
        throw new Error("QR code không khớp với ca làm việc");
      }
      if (parsedQR.employeeId !== employeeId) {
        throw new Error("QR code không khớp với nhân viên");
      }
    }

    // Kiểm tra shift registration
    const registration = await prisma.shiftRegistration.findUnique({
      where: { id: shiftRegistrationId, deletedAt: null },
      include: {
        shift: {
          include: {
            shiftType: true,
          },
        },
        employee: true,
      },
    });

    if (!registration) {
      throw new Error("Không tìm thấy đăng ký ca làm việc");
    }

    if (registration.employeeId !== employeeId) {
      throw new Error("Bạn không có quyền check-in ca này");
    }

    if (registration.status !== "approved") {
      throw new Error("Ca làm việc chưa được duyệt");
    }

    // Kiểm tra đã check-in chưa
    const existingAttendance = await prisma.attendance.findUnique({
      where: { shiftRegistrationId, deletedAt: null },
    });

    if (existingAttendance) {
      throw new Error("Bạn đã check-in ca này rồi");
    }

    // Validate GPS location
    const isValidLocation = validateLocation(latitude, longitude);
    const distance = getDistanceFromShop(latitude, longitude);

    if (!isValidLocation) {
      throw new Error(
        `Bạn nằm ngoài phạm vi check-in (${distance}m). Vui lòng đến quán để check-in.`
      );
    }

    // Create attendance
    const attendance = await prisma.attendance.create({
      data: {
        shiftRegistrationId,
        checkInTime: new Date(),
        checkInLat: latitude,
        checkInLong: longitude,
        verified: isValidLocation,
      },
      include: {
        shiftRegistration: {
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
        },
      },
    });

    return {
      ...attendance,
      distance,
      message: "Check-in thành công",
    };
  }

  /**
   * Check-out
   */
  static async checkOut(data: CheckOutData) {
    const { attendanceId, employeeId, latitude, longitude } = data;

    // Validate coordinates
    if (!isValidCoordinates(latitude, longitude)) {
      throw new Error("Tọa độ GPS không hợp lệ");
    }

    // Kiểm tra attendance tồn tại
    const attendance = await prisma.attendance.findUnique({
      where: { id: attendanceId, deletedAt: null },
      include: {
        shiftRegistration: {
          include: {
            employee: true,
            shift: {
              include: {
                shiftType: true,
              },
            },
          },
        },
      },
    });

    if (!attendance) {
      throw new Error("Không tìm thấy lượt check-in");
    }

    if (attendance.shiftRegistration.employeeId !== employeeId) {
      throw new Error("Bạn không có quyền check-out ca này");
    }

    if (attendance.checkOutTime) {
      throw new Error("Bạn đã check-out ca này rồi");
    }

    // Validate GPS
    const isValidLocation = validateLocation(latitude, longitude);
    const distance = getDistanceFromShop(latitude, longitude);

    if (!isValidLocation) {
      throw new Error(
        `Bạn nằm ngoài phạm vi check-out (${distance}m). Vui lòng đến quán để check-out.`
      );
    }

    // Calculate actual hours
    const checkOutTime = new Date();
    const checkInTime = attendance.checkInTime!;
    const diffMs = checkOutTime.getTime() - checkInTime.getTime();
    const actualHours = parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));

    // Update attendance
    const updated = await prisma.attendance.update({
      where: { id: attendanceId },
      data: {
        checkOutTime,
        checkOutLat: latitude,
        checkOutLong: longitude,
        actualHours,
        verified: attendance.verified && isValidLocation,
      },
      include: {
        shiftRegistration: {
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
        },
      },
    });

    return {
      ...updated,
      distance,
      message: "Check-out thành công",
    };
  }

  /**
   * Generate QR code để check-in
   */
  static async generateQRForCheckIn(
    shiftRegistrationId: number,
    employeeId: number
  ) {
    // Verify registration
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
      throw new Error("Không tìm thấy đăng ký ca");
    }

    if (registration.employeeId !== employeeId) {
      throw new Error("Bạn không có quyền tạo QR cho ca này");
    }

    if (registration.status !== "approved") {
      throw new Error("Ca chưa được duyệt");
    }

    // Check đã check-in chưa
    const existingAttendance = await prisma.attendance.findUnique({
      where: { shiftRegistrationId, deletedAt: null },
    });

    if (existingAttendance) {
      throw new Error("Bạn đã check-in ca này rồi");
    }

    const qrCode = await generateCheckInQR(shiftRegistrationId, employeeId);

    return {
      qrCode,
      shiftRegistrationId,
      shift: registration.shift,
      expiresIn: "5 phút",
    };
  }

  /**
   * Lấy lịch sử chấm công của nhân viên
   */
  static async getMyAttendance(
    employeeId: number,
    params: {
      startDate?: string;
      endDate?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const { startDate, endDate, page = 1, limit = 50 } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
      shiftRegistration: {
        employeeId,
        deletedAt: null,
      },
    };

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

    const [attendances, total] = await Promise.all([
      prisma.attendance.findMany({
        where,
        skip,
        take: limit,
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
        orderBy: { checkInTime: "desc" },
      }),
      prisma.attendance.count({ where }),
    ]);

    return {
      data: attendances,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Admin lấy tất cả lịch sử chấm công
   */
  static async getAll(params: {
    employeeId?: number;
    startDate?: string;
    endDate?: string;
    verified?: boolean;
    page?: number;
    limit?: number;
  }) {
    const {
      employeeId,
      startDate,
      endDate,
      verified,
      page = 1,
      limit = 50,
    } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
    };

    if (employeeId) {
      where.shiftRegistration = {
        employeeId,
        deletedAt: null,
      };
    }

    if (verified !== undefined) {
      where.verified = verified;
    }

    if (startDate || endDate) {
      if (!where.shiftRegistration) {
        where.shiftRegistration = { deletedAt: null };
      }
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

    const [attendances, total] = await Promise.all([
      prisma.attendance.findMany({
        where,
        skip,
        take: limit,
        include: {
          shiftRegistration: {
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
            },
          },
        },
        orderBy: { checkInTime: "desc" },
      }),
      prisma.attendance.count({ where }),
    ]);

    return {
      data: attendances,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Thống kê chấm công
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
      where.shiftRegistration = {
        employeeId: params.employeeId,
        deletedAt: null,
      };
    }

    if (params?.startDate || params?.endDate) {
      if (!where.shiftRegistration) {
        where.shiftRegistration = { deletedAt: null };
      }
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

    const [totalCheckins, completedShifts, inProgressShifts, totalHours] =
      await Promise.all([
        prisma.attendance.count({ where }),
        prisma.attendance.count({
          where: {
            ...where,
            checkOutTime: { not: null },
          },
        }),
        prisma.attendance.count({
          where: {
            ...where,
            checkOutTime: null,
          },
        }),
        prisma.attendance.aggregate({
          where: {
            ...where,
            actualHours: { not: null },
          },
          _sum: {
            actualHours: true,
          },
        }),
      ]);

    return {
      totalCheckins,
      completedShifts,
      inProgressShifts,
      totalHours: totalHours._sum.actualHours || 0,
    };
  }
}
