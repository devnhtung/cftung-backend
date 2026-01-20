import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Tạo Admin user
  const adminPassword = await bcrypt.hash("admin123", 10);

  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      passwordHash: adminPassword,
      userType: "admin",
    },
  });
  console.log("✅ Admin user created:", admin.username);

  // Tạo Roles mẫu
  const roles = [
    {
      name: "Phục vụ",
      description: "Nhân viên phục vụ khách hàng",
      baseHourlySalary: 25000,
    },
    {
      name: "Pha chế",
      description: "Nhân viên pha chế đồ uống",
      baseHourlySalary: 30000,
    },
    {
      name: "Quản lý ca",
      description: "Quản lý ca làm việc",
      baseHourlySalary: 40000,
    },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: {},
      create: role,
    });
  }
  console.log("✅ Roles created");

  // Tạo ShiftTypes mẫu
  const shiftTypes = [
    {
      name: "Ca sáng",
      startTime: new Date("2024-01-01T07:00:00"),
      endTime: new Date("2024-01-01T11:00:00"),
    },
    {
      name: "Ca trưa",
      startTime: new Date("2024-01-01T11:00:00"),
      endTime: new Date("2024-01-01T15:00:00"),
    },
    {
      name: "Ca chiều",
      startTime: new Date("2024-01-01T15:00:00"),
      endTime: new Date("2024-01-01T19:00:00"),
    },
    {
      name: "Ca tối",
      startTime: new Date("2024-01-01T19:00:00"),
      endTime: new Date("2024-01-01T23:00:00"),
    },
  ];

  for (const shiftType of shiftTypes) {
    await prisma.shiftType.upsert({
      where: { name: shiftType.name },
      update: {},
      create: shiftType,
    });
  }
  console.log("✅ Shift types created");

  console.log("🎉 Seeding completed!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
