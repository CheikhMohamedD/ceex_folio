-- La Boussole devient un jeu : quêtes et boss, gardiens, combats, fiche du joueur.
-- Rien d'existant n'est modifié : rêves, tâches, publications et contenus restent en place.
-- Une demande retient aussi par où elle est partie (WhatsApp ou email).

-- AlterTable
ALTER TABLE "ClientRequest" ADD COLUMN     "via" VARCHAR(10);

-- CreateEnum
CREATE TYPE "QuestKind" AS ENUM ('QUEST', 'BOSS');

-- CreateEnum
CREATE TYPE "QuestSize" AS ENUM ('QUICK', 'MEDIUM', 'PROJECT');

-- CreateTable
CREATE TABLE "CompassQuest" (
    "id" VARCHAR(80) NOT NULL,
    "kind" "QuestKind" NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "domain" VARCHAR(20) NOT NULL,
    "otherDomains" VARCHAR(20)[] DEFAULT ARRAY[]::VARCHAR(20)[],
    "size" "QuestSize",
    "horizon" "TaskHorizon",
    "xp" INTEGER,
    "requires" VARCHAR(80)[] DEFAULT ARRAY[]::VARCHAR(80)[],
    "due" DATE,
    "note" VARCHAR(2000) NOT NULL DEFAULT '',
    "proposed" BOOLEAN NOT NULL DEFAULT false,
    "answers" VARCHAR(20)[] DEFAULT ARRAY[]::VARCHAR(20)[],
    "doneAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompassQuest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompassGuardian" (
    "questId" VARCHAR(80) NOT NULL,
    "questions" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompassGuardian_pkey" PRIMARY KEY ("questId")
);

-- CreateTable
CREATE TABLE "CompassFight" (
    "questId" VARCHAR(80) NOT NULL,
    "attempts" INTEGER NOT NULL,
    "best" INTEGER NOT NULL,
    "lastAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompassFight_pkey" PRIMARY KEY ("questId")
);

-- CreateTable
CREATE TABLE "CompassProfile" (
    "key" VARCHAR(20) NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompassProfile_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "CompassQuest_domain_idx" ON "CompassQuest"("domain");
