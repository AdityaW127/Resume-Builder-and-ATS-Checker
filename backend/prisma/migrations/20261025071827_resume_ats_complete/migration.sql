-- AlterTable
ALTER TABLE "ats_report_sections" ADD COLUMN     "details" JSONB;

-- AlterTable
ALTER TABLE "ats_reports" ADD COLUMN     "resume_version" INTEGER,
ADD COLUMN     "source_name" TEXT,
ADD COLUMN     "source_type" TEXT NOT NULL DEFAULT 'UPLOAD';
