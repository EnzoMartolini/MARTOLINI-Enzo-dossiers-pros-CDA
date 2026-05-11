/*
  Warnings:

  - You are about to drop the column `id_profil_player` on the `ProfilPlayerLeagueOfLegend` table. All the data in the column will be lost.
  - You are about to drop the column `id_profil_player` on the `TeamJoinRequest` table. All the data in the column will be lost.
  - You are about to drop the `ProfilPlayer` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[id_user]` on the table `ProfilPlayerLeagueOfLegend` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `id_user` to the `ProfilPlayerLeagueOfLegend` table without a default value. This is not possible if the table is not empty.
  - Added the required column `game` to the `Team` table without a default value. This is not possible if the table is not empty.
  - Added the required column `id_user` to the `TeamJoinRequest` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "GameTitle" AS ENUM ('LEAGUE_OF_LEGENDS');

-- DropForeignKey
ALTER TABLE "ProfilPlayer" DROP CONSTRAINT "ProfilPlayer_id_user_fkey";

-- DropForeignKey
ALTER TABLE "ProfilPlayer" DROP CONSTRAINT "ProfilPlayer_team_id_fkey";

-- DropForeignKey
ALTER TABLE "ProfilPlayerLeagueOfLegend" DROP CONSTRAINT "ProfilPlayerLeagueOfLegend_id_profil_player_fkey";

-- DropForeignKey
ALTER TABLE "TeamJoinRequest" DROP CONSTRAINT "TeamJoinRequest_id_profil_player_fkey";

-- DropIndex
DROP INDEX "ProfilPlayerLeagueOfLegend_id_profil_player_key";

-- AlterTable
ALTER TABLE "ProfilPlayerLeagueOfLegend" DROP COLUMN "id_profil_player",
ADD COLUMN     "id_user" INTEGER NOT NULL,
ADD COLUMN     "team_id" INTEGER;

-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "game" "GameTitle" NOT NULL;

-- AlterTable
ALTER TABLE "TeamJoinRequest" DROP COLUMN "id_profil_player",
ADD COLUMN     "id_user" INTEGER NOT NULL,
ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- DropTable
DROP TABLE "ProfilPlayer";

-- CreateIndex
CREATE UNIQUE INDEX "ProfilPlayerLeagueOfLegend_id_user_key" ON "ProfilPlayerLeagueOfLegend"("id_user");

-- AddForeignKey
ALTER TABLE "ProfilPlayerLeagueOfLegend" ADD CONSTRAINT "ProfilPlayerLeagueOfLegend_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfilPlayerLeagueOfLegend" ADD CONSTRAINT "ProfilPlayerLeagueOfLegend_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamJoinRequest" ADD CONSTRAINT "TeamJoinRequest_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
