-- Phase 1 LMS: server-side progress, notes, assessment attempts, certificates.

-- CreateTable
CREATE TABLE "LessonState" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "lessonSlug" TEXT NOT NULL,
    "reachedScreen" INTEGER NOT NULL DEFAULT 0,
    "timeMs" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LessonState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Note" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "lessonSlug" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuizAttempt" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'quiz',
    "attemptNo" INTEGER NOT NULL DEFAULT 1,
    "score" INTEGER NOT NULL,
    "passed" BOOLEAN NOT NULL DEFAULT false,
    "durationMs" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuizAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Certificate" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LessonState_token_lessonSlug_key" ON "LessonState"("token", "lessonSlug");

-- CreateIndex
CREATE UNIQUE INDEX "Note_token_lessonSlug_key" ON "Note"("token", "lessonSlug");

-- CreateIndex
CREATE INDEX "QuizAttempt_token_kind_idx" ON "QuizAttempt"("token", "kind");

-- CreateIndex
CREATE INDEX "Certificate_token_idx" ON "Certificate"("token");

-- AddForeignKey
ALTER TABLE "LessonState" ADD CONSTRAINT "LessonState_token_fkey" FOREIGN KEY ("token") REFERENCES "Employee"("token") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_token_fkey" FOREIGN KEY ("token") REFERENCES "Employee"("token") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_token_fkey" FOREIGN KEY ("token") REFERENCES "Employee"("token") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_token_fkey" FOREIGN KEY ("token") REFERENCES "Employee"("token") ON DELETE CASCADE ON UPDATE CASCADE;
