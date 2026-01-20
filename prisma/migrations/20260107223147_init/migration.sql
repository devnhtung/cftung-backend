-- CreateEnum
CREATE TYPE "UserType" AS ENUM ('admin', 'employee', 'customer');

-- CreateEnum
CREATE TYPE "RegistrationStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "CompletionStatus" AS ENUM ('in_progress', 'completed', 'redo', 'unable');

-- CreateEnum
CREATE TYPE "SalaryStatus" AS ENUM ('pending', 'paid');

-- CreateEnum
CREATE TYPE "AdvanceStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "username" VARCHAR(50) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "user_type" "UserType" NOT NULL,
    "employee_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employees" (
    "id" SERIAL NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(15) NOT NULL,
    "address" VARCHAR(255),
    "dob" DATE,
    "cccd" VARCHAR(20) NOT NULL,
    "join_date" DATE NOT NULL,
    "salary_coefficient" DECIMAL(5,2) NOT NULL DEFAULT 1.00,
    "role_id" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "description" TEXT,
    "base_hourly_salary" DECIMAL(10,2) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shift_types" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "start_time" TIME NOT NULL,
    "end_time" TIME NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "shift_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" SERIAL NOT NULL,
    "role_id" INTEGER,
    "shift_type_id" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shifts" (
    "id" SERIAL NOT NULL,
    "date" DATE NOT NULL,
    "shift_type_id" INTEGER NOT NULL,
    "notes" TEXT,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shift_registrations" (
    "id" SERIAL NOT NULL,
    "shift_id" INTEGER NOT NULL,
    "employee_id" INTEGER NOT NULL,
    "status" "RegistrationStatus" NOT NULL DEFAULT 'pending',
    "registration_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approval_date" TIMESTAMP(3),
    "approver_id" INTEGER,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "shift_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklist_completions" (
    "id" SERIAL NOT NULL,
    "shift_registration_id" INTEGER NOT NULL,
    "task_id" INTEGER NOT NULL,
    "completed_by" INTEGER,
    "status" "CompletionStatus" NOT NULL DEFAULT 'in_progress',
    "completion_time" TIMESTAMP(3),
    "manager_rating" DECIMAL(3,1),
    "completion_image_url" VARCHAR(255),
    "notes" TEXT,
    "manager_notes" TEXT,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "checklist_completions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendances" (
    "id" SERIAL NOT NULL,
    "shift_registration_id" INTEGER NOT NULL,
    "check_in_time" TIMESTAMP(3),
    "check_out_time" TIMESTAMP(3),
    "check_in_lat" DECIMAL(10,6),
    "check_in_long" DECIMAL(10,6),
    "check_out_lat" DECIMAL(10,6),
    "check_out_long" DECIMAL(10,6),
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "actual_hours" DECIMAL(5,2),
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "attendances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "salaries" (
    "id" SERIAL NOT NULL,
    "employee_id" INTEGER NOT NULL,
    "month_year" DATE NOT NULL,
    "base_salary" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "advances_total" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "bonus" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "penalty" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "final_salary" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "status" "SalaryStatus" NOT NULL DEFAULT 'pending',
    "payment_date" TIMESTAMP(3),
    "notes" TEXT,
    "details_generated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "salaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "salary_advances" (
    "id" SERIAL NOT NULL,
    "employee_id" INTEGER NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "request_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approval_date" TIMESTAMP(3),
    "approver_id" INTEGER,
    "status" "AdvanceStatus" NOT NULL DEFAULT 'pending',
    "notes" TEXT,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "salary_advances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "salary_shift_details" (
    "id" SERIAL NOT NULL,
    "salary_id" INTEGER NOT NULL,
    "shift_registration_id" INTEGER NOT NULL,
    "shift_date" DATE NOT NULL,
    "shift_type_name" VARCHAR(50) NOT NULL,
    "actual_hours" DECIMAL(5,2) NOT NULL,
    "base_hourly_salary" DECIMAL(10,2) NOT NULL,
    "salary_coefficient" DECIMAL(5,2) NOT NULL,
    "shift_salary" DECIMAL(15,2) NOT NULL,
    "bonus" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "penalty" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "notes" TEXT,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "salary_shift_details_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "employees_phone_key" ON "employees"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "employees_cccd_key" ON "employees"("cccd");

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "shift_types_name_key" ON "shift_types"("name");

-- CreateIndex
CREATE UNIQUE INDEX "shifts_date_shift_type_id_key" ON "shifts"("date", "shift_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "attendances_shift_registration_id_key" ON "attendances"("shift_registration_id");

-- CreateIndex
CREATE UNIQUE INDEX "salaries_employee_id_month_year_key" ON "salaries"("employee_id", "month_year");

-- CreateIndex
CREATE UNIQUE INDEX "salary_shift_details_salary_id_shift_registration_id_key" ON "salary_shift_details"("salary_id", "shift_registration_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_shift_type_id_fkey" FOREIGN KEY ("shift_type_id") REFERENCES "shift_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_shift_type_id_fkey" FOREIGN KEY ("shift_type_id") REFERENCES "shift_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_registrations" ADD CONSTRAINT "shift_registrations_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_registrations" ADD CONSTRAINT "shift_registrations_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_registrations" ADD CONSTRAINT "shift_registrations_approver_id_fkey" FOREIGN KEY ("approver_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_completions" ADD CONSTRAINT "checklist_completions_shift_registration_id_fkey" FOREIGN KEY ("shift_registration_id") REFERENCES "shift_registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_completions" ADD CONSTRAINT "checklist_completions_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_completions" ADD CONSTRAINT "checklist_completions_completed_by_fkey" FOREIGN KEY ("completed_by") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_shift_registration_id_fkey" FOREIGN KEY ("shift_registration_id") REFERENCES "shift_registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salaries" ADD CONSTRAINT "salaries_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary_advances" ADD CONSTRAINT "salary_advances_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary_advances" ADD CONSTRAINT "salary_advances_approver_id_fkey" FOREIGN KEY ("approver_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary_shift_details" ADD CONSTRAINT "salary_shift_details_salary_id_fkey" FOREIGN KEY ("salary_id") REFERENCES "salaries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary_shift_details" ADD CONSTRAINT "salary_shift_details_shift_registration_id_fkey" FOREIGN KEY ("shift_registration_id") REFERENCES "shift_registrations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
