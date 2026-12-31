-- AlterTable
ALTER TABLE "IssuedSession" ADD COLUMN     "paused" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "TypingSession" ADD COLUMN     "paused" BOOLEAN NOT NULL DEFAULT false;

