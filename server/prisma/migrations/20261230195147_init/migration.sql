-- CreateEnum
CREATE TYPE "Outcome" AS ENUM ('passed', 'flaky', 'failed', 'skipped');

-- CreateTable
CREATE TABLE "Repo" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Repo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Run" (
    "id" SERIAL NOT NULL,
    "repoId" INTEGER NOT NULL,
    "branch" TEXT NOT NULL,
    "commit" TEXT NOT NULL,
    "rerunSeconds" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Run_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Test" (
    "id" SERIAL NOT NULL,
    "repoId" INTEGER NOT NULL,
    "file" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "lastFlakyAt" TIMESTAMP(3),
    "quarantinedAt" TIMESTAMP(3),
    "quarantinedBy" TEXT,

    CONSTRAINT "Test_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Result" (
    "id" SERIAL NOT NULL,
    "runId" INTEGER NOT NULL,
    "testId" INTEGER NOT NULL,
    "outcome" "Outcome" NOT NULL,
    "attempts" INTEGER NOT NULL,
    "seconds" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "Result_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Repo_name_key" ON "Repo"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Repo_tokenHash_key" ON "Repo"("tokenHash");

-- CreateIndex
CREATE INDEX "Run_repoId_id_idx" ON "Run"("repoId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Test_repoId_file_name_key" ON "Test"("repoId", "file", "name");

-- CreateIndex
CREATE INDEX "Result_testId_id_idx" ON "Result"("testId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Result_runId_testId_key" ON "Result"("runId", "testId");

-- AddForeignKey
ALTER TABLE "Run" ADD CONSTRAINT "Run_repoId_fkey" FOREIGN KEY ("repoId") REFERENCES "Repo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Test" ADD CONSTRAINT "Test_repoId_fkey" FOREIGN KEY ("repoId") REFERENCES "Repo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Result" ADD CONSTRAINT "Result_runId_fkey" FOREIGN KEY ("runId") REFERENCES "Run"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Result" ADD CONSTRAINT "Result_testId_fkey" FOREIGN KEY ("testId") REFERENCES "Test"("id") ON DELETE CASCADE ON UPDATE CASCADE;
