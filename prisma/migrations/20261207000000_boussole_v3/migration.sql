-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('IDEA', 'EXPLORATION', 'IN_PROGRESS', 'DELIVERED', 'PAUSED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "TaskHorizon" AS ENUM ('SHORT', 'MEDIUM', 'LONG');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'DONE');

-- CreateEnum
CREATE TYPE "PostPillar" AS ENUM ('BUILD', 'LEARN', 'FINTECH', 'DESIGN');

-- CreateEnum
CREATE TYPE "PostStatus" AS ENUM ('IDEA', 'DRAFT', 'SCHEDULED', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "CompassSection" AS ENUM ('AGENDA', 'AGENDA_QUOTE', 'RITUAL', 'STRENGTH', 'STRENGTH_TIP', 'WEAKNESS', 'PLAN_30', 'PLAN_6M', 'PLAN_3Y', 'PLAN_3Y_QUOTE', 'PRINCIPLE', 'POST_RULE');

-- CreateEnum
CREATE TYPE "EntryTone" AS ENUM ('NONE', 'ACCENT', 'GOLD');

-- La Boussole passe au modèle de l'artefact « La Boussole du Fondateur ». Les données
-- existantes sont gardées : notes sur 5 doublées, parcours en 9 étapes converti en statut,
-- activités de la chaîne de valeur reprises sans commentaire, description d'un rêve
-- devenue son « pourquoi ».

-- AlterTable
ALTER TABLE "CompassProject" ADD COLUMN     "category" VARCHAR(30) NOT NULL DEFAULT 'other',
ADD COLUMN     "description" VARCHAR(2000),
ADD COLUMN     "dimFlux" VARCHAR(2000),
ADD COLUMN     "dimInfo" VARCHAR(2000),
ADD COLUMN     "dimOrga" VARCHAR(2000),
ADD COLUMN     "dimPartners" VARCHAR(2000),
ADD COLUMN     "importedId" VARCHAR(80),
ADD COLUMN     "metric" VARCHAR(400),
ADD COLUMN     "notes" VARCHAR(6000),
ADD COLUMN     "revenueScore" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN     "status" "ProjectStatus" NOT NULL DEFAULT 'IDEA',
ADD COLUMN     "svsDemand" VARCHAR(2000),
ADD COLUMN     "svsValue" VARCHAR(2000),
ADD COLUMN     "target" VARCHAR(600),
ADD COLUMN     "valueChain" JSONB NOT NULL DEFAULT '[]',
ALTER COLUMN "title" SET DATA TYPE VARCHAR(160);

UPDATE "CompassProject" SET
  "feasibilityScore" = "feasibilityScore" * 2,
  "impactScore" = "impactScore" * 2,
  "status" = (CASE
    WHEN "itilStep" >= 7 THEN 'DELIVERED'
    WHEN "itilStep" >= 4 THEN 'IN_PROGRESS'
    WHEN "itilStep" >= 2 THEN 'EXPLORATION'
    ELSE 'IDEA'
  END)::"ProjectStatus",
  "valueChain" = COALESCE(
    (SELECT jsonb_agg(jsonb_build_object('key', activity, 'note', ''))
       FROM unnest("valueChainActivities") AS activity),
    '[]'::jsonb
  );

ALTER TABLE "CompassProject" DROP COLUMN "itilStep",
DROP COLUMN "valueChainActivities",
ALTER COLUMN "revenueScore" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Dream" RENAME COLUMN "description" TO "why";
ALTER TABLE "Dream" ALTER COLUMN "why" SET DATA TYPE VARCHAR(2000),
ADD COLUMN     "firstStep" VARCHAR(600),
ADD COLUMN     "importedId" VARCHAR(80),
ADD COLUMN     "milestones" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "obstacle" VARCHAR(2000),
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "title" SET DATA TYPE VARCHAR(160);

UPDATE "Dream" SET "horizon" = '20Y' WHERE "horizon" = 'LIFE';

-- CreateTable
CREATE TABLE "CompassTask" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "notes" VARCHAR(2000),
    "horizon" "TaskHorizon",
    "importance" INTEGER NOT NULL DEFAULT 2,
    "due" DATE,
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "project" VARCHAR(80),
    "doneAt" TIMESTAMP(3),
    "importedId" VARCHAR(80),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompassTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompassPost" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "pillar" "PostPillar" NOT NULL DEFAULT 'BUILD',
    "lang" VARCHAR(2) NOT NULL DEFAULT 'FR',
    "status" "PostStatus" NOT NULL DEFAULT 'IDEA',
    "date" DATE,
    "body" VARCHAR(3000) NOT NULL DEFAULT '',
    "impressions" INTEGER,
    "reactions" INTEGER,
    "comments" INTEGER,
    "followers" INTEGER,
    "importedId" VARCHAR(80),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompassPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompassEntry" (
    "id" TEXT NOT NULL,
    "section" "CompassSection" NOT NULL,
    "group" VARCHAR(120) NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL,
    "label" VARCHAR(60),
    "title" VARCHAR(400) NOT NULL,
    "body" VARCHAR(2000),
    "extra" VARCHAR(1000),
    "tone" "EntryTone" NOT NULL DEFAULT 'NONE',
    "done" BOOLEAN NOT NULL DEFAULT false,
    "doneAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompassEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CompassTask_importedId_key" ON "CompassTask"("importedId");

-- CreateIndex
CREATE INDEX "CompassTask_status_due_idx" ON "CompassTask"("status", "due");

-- CreateIndex
CREATE UNIQUE INDEX "CompassPost_importedId_key" ON "CompassPost"("importedId");

-- CreateIndex
CREATE INDEX "CompassPost_date_idx" ON "CompassPost"("date");

-- CreateIndex
CREATE INDEX "CompassEntry_section_position_idx" ON "CompassEntry"("section", "position");

-- CreateIndex
CREATE UNIQUE INDEX "CompassProject_importedId_key" ON "CompassProject"("importedId");

-- CreateIndex
CREATE UNIQUE INDEX "Dream_importedId_key" ON "Dream"("importedId");

