-- Legacy root API schema only. The production upgrade uses backend/prisma.
ALTER TYPE "Role" RENAME VALUE 'alphaAgent' TO 'manager';
ALTER TYPE "Role" RENAME VALUE 'agent' TO 'support';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'editor';
ALTER TABLE "users" RENAME COLUMN "agentDomain" TO "staffDomain";
ALTER TABLE IF EXISTS "agents" RENAME TO "staff_profiles";
