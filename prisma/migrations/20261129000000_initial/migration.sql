-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "kidex";
REVOKE ALL ON SCHEMA "kidex" FROM PUBLIC;

-- CreateEnum
CREATE TYPE "kidex"."AdminRole" AS ENUM ('ADMIN', 'TUTOR');

-- CreateEnum
CREATE TYPE "kidex"."EnrollmentStatus" AS ENUM ('NEW', 'CONTACTED', 'CONFIRMED');

-- CreateEnum
CREATE TYPE "kidex"."VerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'WAITLISTED');

-- CreateEnum
CREATE TYPE "kidex"."QuoteStatus" AS ENUM ('NOT_SENT', 'SENT', 'ACCEPTED', 'DECLINED');

-- CreateEnum
CREATE TYPE "kidex"."InquiryKind" AS ENUM ('CONTACT', 'SCHOOL');

-- CreateEnum
CREATE TYPE "kidex"."StudentStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "kidex"."CourseStatus" AS ENUM ('PUBLISHED', 'DRAFT', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "kidex"."ClassStatus" AS ENUM ('UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "kidex"."ClassMode" AS ENUM ('ONLINE', 'HYBRID');

-- CreateEnum
CREATE TYPE "kidex"."ResourceType" AS ENUM ('PDF', 'VIDEO', 'SCRATCH_PROJECT', 'ASSIGNMENT', 'IMAGE', 'WORKSHEET', 'GUIDE');

-- CreateEnum
CREATE TYPE "kidex"."ResourceVisibility" AS ENUM ('STUDENTS', 'PARENTS', 'INTERNAL');

-- CreateEnum
CREATE TYPE "kidex"."NotificationAudience" AS ENUM ('ALL', 'STUDENTS', 'PARENTS', 'STAFF');

-- CreateEnum
CREATE TYPE "kidex"."NotificationChannel" AS ENUM ('EMAIL', 'IN_APP', 'WHATSAPP');

-- CreateEnum
CREATE TYPE "kidex"."NotificationStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'SENT');

-- CreateTable
CREATE TABLE "kidex"."AdminUser" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "authUserId" UUID,
    "role" "kidex"."AdminRole" NOT NULL DEFAULT 'ADMIN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."LoginHistory" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "success" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoginHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."Enrollment" (
    "id" TEXT NOT NULL,
    "requestId" TEXT,
    "guardianConsentedAt" TIMESTAMP(3),
    "quoteAmountMinor" INTEGER,
    "quoteCurrency" TEXT,
    "quoteStatus" "kidex"."QuoteStatus" NOT NULL DEFAULT 'NOT_SENT',
    "studentName" TEXT NOT NULL,
    "parentName" TEXT NOT NULL,
    "ageClass" TEXT NOT NULL,
    "whatsappNumber" TEXT NOT NULL,
    "emailAddress" TEXT NOT NULL,
    "selectedCourse" TEXT NOT NULL,
    "message" TEXT NOT NULL DEFAULT '',
    "status" "kidex"."EnrollmentStatus" NOT NULL DEFAULT 'NEW',
    "verificationStatus" "kidex"."VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Enrollment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."Student" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "parentName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "ageClass" TEXT NOT NULL,
    "assignedCourse" TEXT NOT NULL,
    "enrollmentId" TEXT,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "status" "kidex"."StudentStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Student_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."Attendance" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "classId" TEXT,
    "present" BOOLEAN NOT NULL,
    "markedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."Course" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "level" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "instructor" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "enrolledCount" INTEGER NOT NULL DEFAULT 0,
    "learningObjectives" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "thumbnail" TEXT,
    "status" "kidex"."CourseStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."ClassSchedule" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "batchName" TEXT NOT NULL,
    "date" TIMESTAMP(3),
    "day" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "instructor" TEXT NOT NULL,
    "mode" "kidex"."ClassMode" NOT NULL DEFAULT 'ONLINE',
    "meetingLink" TEXT,
    "capacity" INTEGER,
    "status" "kidex"."ClassStatus" NOT NULL DEFAULT 'UPCOMING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."Resource" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" "kidex"."ResourceType" NOT NULL,
    "courseId" TEXT,
    "fileUrl" TEXT,
    "visibility" "kidex"."ResourceVisibility" NOT NULL DEFAULT 'STUDENTS',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Resource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."Notification" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "audience" "kidex"."NotificationAudience" NOT NULL DEFAULT 'ALL',
    "channel" "kidex"."NotificationChannel" NOT NULL DEFAULT 'EMAIL',
    "status" "kidex"."NotificationStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."PlatformSettings" (
    "id" TEXT NOT NULL DEFAULT 'platform',
    "allowPublicEnrollment" BOOLEAN NOT NULL DEFAULT true,
    "requireManualVerification" BOOLEAN NOT NULL DEFAULT true,
    "sendAutoConfirmation" BOOLEAN NOT NULL DEFAULT true,
    "maintenanceMode" BOOLEAN NOT NULL DEFAULT false,
    "supportEmail" TEXT NOT NULL DEFAULT 'support@codekidzz.local',
    "supportPhone" TEXT NOT NULL DEFAULT '+92 300 0000000',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Karachi',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."Inquiry" (
    "id" TEXT NOT NULL,
    "requestId" TEXT,
    "kind" "kidex"."InquiryKind" NOT NULL,
    "contactName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "schoolName" TEXT,
    "role" TEXT,
    "phone" TEXT,
    "studentCount" TEXT,
    "programInterest" TEXT,
    "message" TEXT NOT NULL DEFAULT '',
    "contacted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Inquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."RequestLimit" (
    "id" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RequestLimit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kidex"."StaffSession" (
    "tokenHash" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffSession_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "kidex"."AdminUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_authUserId_key" ON "kidex"."AdminUser"("authUserId");

-- CreateIndex
CREATE UNIQUE INDEX "Enrollment_requestId_key" ON "kidex"."Enrollment"("requestId");

-- CreateIndex
CREATE INDEX "Enrollment_createdAt_id_idx" ON "kidex"."Enrollment"("createdAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Student_enrollmentId_key" ON "kidex"."Student"("enrollmentId");

-- CreateIndex
CREATE UNIQUE INDEX "Inquiry_requestId_key" ON "kidex"."Inquiry"("requestId");

-- CreateIndex
CREATE INDEX "Inquiry_createdAt_id_idx" ON "kidex"."Inquiry"("createdAt", "id");

-- CreateIndex
CREATE INDEX "RequestLimit_expiresAt_idx" ON "kidex"."RequestLimit"("expiresAt");

-- CreateIndex
CREATE INDEX "StaffSession_adminId_idx" ON "kidex"."StaffSession"("adminId");

-- CreateIndex
CREATE INDEX "StaffSession_expiresAt_idx" ON "kidex"."StaffSession"("expiresAt");

-- AddForeignKey
ALTER TABLE "kidex"."LoginHistory" ADD CONSTRAINT "LoginHistory_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "kidex"."AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kidex"."Student" ADD CONSTRAINT "Student_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "kidex"."Enrollment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kidex"."Attendance" ADD CONSTRAINT "Attendance_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "kidex"."Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kidex"."ClassSchedule" ADD CONSTRAINT "ClassSchedule_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "kidex"."Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kidex"."Resource" ADD CONSTRAINT "Resource_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "kidex"."Course"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kidex"."StaffSession" ADD CONSTRAINT "StaffSession_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "kidex"."AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
