-- DropForeignKey
ALTER TABLE "Pick" DROP CONSTRAINT "Pick_champion_id_fkey";

-- AddForeignKey
ALTER TABLE "Pick" ADD CONSTRAINT "Pick_champion_id_fkey" FOREIGN KEY ("champion_id") REFERENCES "Champion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
