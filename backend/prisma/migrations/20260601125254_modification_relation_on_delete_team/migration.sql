-- DropForeignKey
ALTER TABLE "Roster" DROP CONSTRAINT "Roster_id_team_fkey";

-- DropForeignKey
ALTER TABLE "TeamJoinRequest" DROP CONSTRAINT "TeamJoinRequest_id_team_fkey";

-- AddForeignKey
ALTER TABLE "TeamJoinRequest" ADD CONSTRAINT "TeamJoinRequest_id_team_fkey" FOREIGN KEY ("id_team") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Roster" ADD CONSTRAINT "Roster_id_team_fkey" FOREIGN KEY ("id_team") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
