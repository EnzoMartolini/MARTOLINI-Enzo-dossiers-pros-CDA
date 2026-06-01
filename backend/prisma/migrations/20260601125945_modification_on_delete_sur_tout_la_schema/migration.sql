-- DropForeignKey
ALTER TABLE "Ban" DROP CONSTRAINT "Ban_game_id_fkey";

-- DropForeignKey
ALTER TABLE "Ban" DROP CONSTRAINT "Ban_roster_id_fkey";

-- DropForeignKey
ALTER TABLE "CompositionLeagueOfLegendRoster" DROP CONSTRAINT "CompositionLeagueOfLegendRoster_id_profil_player_fkey";

-- DropForeignKey
ALTER TABLE "CompositionLeagueOfLegendRoster" DROP CONSTRAINT "CompositionLeagueOfLegendRoster_id_roster_fkey";

-- DropForeignKey
ALTER TABLE "Game" DROP CONSTRAINT "Game_match_id_fkey";

-- DropForeignKey
ALTER TABLE "GameLeagueOfLegend" DROP CONSTRAINT "GameLeagueOfLegend_game_id_fkey";

-- DropForeignKey
ALTER TABLE "LeagueOfLegendRoster" DROP CONSTRAINT "LeagueOfLegendRoster_roster_id_fkey";

-- DropForeignKey
ALTER TABLE "Match" DROP CONSTRAINT "Match_first_roster_fkey";

-- DropForeignKey
ALTER TABLE "Match" DROP CONSTRAINT "Match_id_tournament_fkey";

-- DropForeignKey
ALTER TABLE "Match" DROP CONSTRAINT "Match_second_roster_fkey";

-- DropForeignKey
ALTER TABLE "Pick" DROP CONSTRAINT "Pick_champion_id_fkey";

-- DropForeignKey
ALTER TABLE "Pick" DROP CONSTRAINT "Pick_game_id_fkey";

-- DropForeignKey
ALTER TABLE "Pick" DROP CONSTRAINT "Pick_roster_id_fkey";

-- DropForeignKey
ALTER TABLE "ProfilPlayerLeagueOfLegend" DROP CONSTRAINT "ProfilPlayerLeagueOfLegend_id_user_fkey";

-- DropForeignKey
ALTER TABLE "Team" DROP CONSTRAINT "Team_owner_id_fkey";

-- DropForeignKey
ALTER TABLE "TeamJoinRequest" DROP CONSTRAINT "TeamJoinRequest_id_user_fkey";

-- DropForeignKey
ALTER TABLE "Tournament" DROP CONSTRAINT "Tournament_owner_id_fkey";

-- DropForeignKey
ALTER TABLE "TournamentRegistration" DROP CONSTRAINT "TournamentRegistration_id_roster_fkey";

-- DropForeignKey
ALTER TABLE "TournamentRegistration" DROP CONSTRAINT "TournamentRegistration_id_tournament_fkey";

-- AddForeignKey
ALTER TABLE "ProfilPlayerLeagueOfLegend" ADD CONSTRAINT "ProfilPlayerLeagueOfLegend_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamJoinRequest" ADD CONSTRAINT "TeamJoinRequest_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeagueOfLegendRoster" ADD CONSTRAINT "LeagueOfLegendRoster_roster_id_fkey" FOREIGN KEY ("roster_id") REFERENCES "Roster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompositionLeagueOfLegendRoster" ADD CONSTRAINT "CompositionLeagueOfLegendRoster_id_profil_player_fkey" FOREIGN KEY ("id_profil_player") REFERENCES "ProfilPlayerLeagueOfLegend"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompositionLeagueOfLegendRoster" ADD CONSTRAINT "CompositionLeagueOfLegendRoster_id_roster_fkey" FOREIGN KEY ("id_roster") REFERENCES "LeagueOfLegendRoster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentRegistration" ADD CONSTRAINT "TournamentRegistration_id_roster_fkey" FOREIGN KEY ("id_roster") REFERENCES "Roster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentRegistration" ADD CONSTRAINT "TournamentRegistration_id_tournament_fkey" FOREIGN KEY ("id_tournament") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_first_roster_fkey" FOREIGN KEY ("first_roster") REFERENCES "Roster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_second_roster_fkey" FOREIGN KEY ("second_roster") REFERENCES "Roster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_id_tournament_fkey" FOREIGN KEY ("id_tournament") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Game" ADD CONSTRAINT "Game_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameLeagueOfLegend" ADD CONSTRAINT "GameLeagueOfLegend_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pick" ADD CONSTRAINT "Pick_champion_id_fkey" FOREIGN KEY ("champion_id") REFERENCES "Champion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pick" ADD CONSTRAINT "Pick_roster_id_fkey" FOREIGN KEY ("roster_id") REFERENCES "LeagueOfLegendRoster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pick" ADD CONSTRAINT "Pick_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "GameLeagueOfLegend"("game_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ban" ADD CONSTRAINT "Ban_roster_id_fkey" FOREIGN KEY ("roster_id") REFERENCES "LeagueOfLegendRoster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ban" ADD CONSTRAINT "Ban_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "GameLeagueOfLegend"("game_id") ON DELETE CASCADE ON UPDATE CASCADE;
