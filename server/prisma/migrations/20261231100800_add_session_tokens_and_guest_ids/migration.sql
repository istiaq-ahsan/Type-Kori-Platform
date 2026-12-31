-- AlterTable
ALTER TABLE "TypingSession" ADD COLUMN     "guestClientId" TEXT;

-- CreateTable
CREATE TABLE "IssuedSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "text" TEXT NOT NULL,
    "source" "SessionSource" NOT NULL,
    "mode" TEXT NOT NULL,
    "durationMs" INTEGER NOT NULL,
    "targetWordCount" INTEGER,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "resultId" TEXT,
    "result" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IssuedSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "IssuedSession_resultId_key" ON "IssuedSession"("resultId");

-- CreateIndex
CREATE INDEX "IssuedSession_expiresAt_idx" ON "IssuedSession"("expiresAt");

-- CreateIndex
CREATE INDEX "IssuedSession_userId_idx" ON "IssuedSession"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TypingSession_guestClientId_key" ON "TypingSession"("guestClientId");

-- AddForeignKey
ALTER TABLE "IssuedSession" ADD CONSTRAINT "IssuedSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

