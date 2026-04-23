-- CreateEnum
CREATE TYPE "Role" AS ENUM ('PLAYER', 'ADMIN', 'MODERATOR');

-- CreateEnum
CREATE TYPE "Position" AS ENUM ('TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT');

-- CreateEnum
CREATE TYPE "RequestSender" AS ENUM ('TEAM', 'PLAYER');

-- CreateEnum
CREATE TYPE "JoinsRequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REFUSED');

-- CreateEnum
CREATE TYPE "TournamentFormat" AS ENUM ('SINGLE_ELIMINATION', 'DOUBLE_ELIMINATION');

-- CreateEnum
CREATE TYPE "SeriesFormat" AS ENUM ('BO1', 'BO3', 'BO5');

-- CreateEnum
CREATE TYPE "TournamentStatus" AS ENUM ('UPCOMING', 'ONGOING', 'FINISHED', 'CANCELLED');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "mail" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'PLAYER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfilPlayer" (
    "id" SERIAL NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_user" INTEGER NOT NULL,

    CONSTRAINT "ProfilPlayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfilPlayerLeagueOfLegend" (
    "id" SERIAL NOT NULL,
    "puuid" TEXT NOT NULL,
    "role" "Position" NOT NULL,
    "rank" TEXT NOT NULL,
    "id_profil_player" INTEGER NOT NULL,

    CONSTRAINT "ProfilPlayerLeagueOfLegend_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Team" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "owner_id" INTEGER NOT NULL,

    CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Roster" (
    "id" SERIAL NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_team" INTEGER NOT NULL,

    CONSTRAINT "Roster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeagueOfLegendRoster" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "roster_id" INTEGER NOT NULL,

    CONSTRAINT "LeagueOfLegendRoster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompositionLeagueOfLegendRoster" (
    "is_captain" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_profil_player" INTEGER NOT NULL,
    "id_roster" INTEGER NOT NULL,

    CONSTRAINT "CompositionLeagueOfLegendRoster_pkey" PRIMARY KEY ("id_profil_player","id_roster")
);

-- CreateTable
CREATE TABLE "TeamJoinRequest" (
    "id" SERIAL NOT NULL,
    "sent_by" "RequestSender" NOT NULL,
    "status" "JoinsRequestStatus" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_profil_player" INTEGER NOT NULL,
    "id_team" INTEGER NOT NULL,

    CONSTRAINT "TeamJoinRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tournament" (
    "id" SERIAL NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_time" TIMESTAMP(3) NOT NULL,
    "format" "TournamentFormat" NOT NULL,
    "seriesFormat" "SeriesFormat" NOT NULL,
    "participation_price" DOUBLE PRECISION,
    "cashprize" DOUBLE PRECISION,
    "max_teams" INTEGER,
    "status" "TournamentStatus" NOT NULL DEFAULT 'UPCOMING',
    "owner_id" INTEGER NOT NULL,

    CONSTRAINT "Tournament_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TournamentRegistration" (
    "id_roster" INTEGER NOT NULL,
    "id_tournament" INTEGER NOT NULL,

    CONSTRAINT "TournamentRegistration_pkey" PRIMARY KEY ("id_roster","id_tournament")
);

-- CreateTable
CREATE TABLE "Match" (
    "id" SERIAL NOT NULL,
    "started_at" TIMESTAMP(3),
    "ended_at" TIMESTAMP(3),
    "first_roster" INTEGER NOT NULL,
    "second_roster" INTEGER NOT NULL,
    "id_tournament" INTEGER NOT NULL,
    "winner" INTEGER,
    "loser" INTEGER,

    CONSTRAINT "Match_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Game" (
    "id" SERIAL NOT NULL,
    "started_at" TIMESTAMP(3),
    "ended_at" TIMESTAMP(3),
    "match_id" INTEGER NOT NULL,
    "winner" INTEGER,
    "loser" INTEGER,

    CONSTRAINT "Game_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameLeagueOfLegend" (
    "game_id" INTEGER NOT NULL,

    CONSTRAINT "GameLeagueOfLegend_pkey" PRIMARY KEY ("game_id")
);

-- CreateTable
CREATE TABLE "Pick" (
    "id" SERIAL NOT NULL,
    "order" INTEGER NOT NULL,
    "champion_id" INTEGER NOT NULL,
    "roster_id" INTEGER NOT NULL,
    "game_id" INTEGER NOT NULL,

    CONSTRAINT "Pick_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ban" (
    "id" SERIAL NOT NULL,
    "order" INTEGER NOT NULL,
    "champion_id" INTEGER NOT NULL,
    "roster_id" INTEGER NOT NULL,
    "game_id" INTEGER NOT NULL,

    CONSTRAINT "Ban_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Champion" (
    "id" SERIAL NOT NULL,
    "riot_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "img_url" TEXT NOT NULL,

    CONSTRAINT "Champion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_mail_key" ON "User"("mail");

-- CreateIndex
CREATE UNIQUE INDEX "ProfilPlayer_id_user_key" ON "ProfilPlayer"("id_user");

-- CreateIndex
CREATE UNIQUE INDEX "ProfilPlayerLeagueOfLegend_puuid_key" ON "ProfilPlayerLeagueOfLegend"("puuid");

-- CreateIndex
CREATE UNIQUE INDEX "ProfilPlayerLeagueOfLegend_id_profil_player_key" ON "ProfilPlayerLeagueOfLegend"("id_profil_player");

-- CreateIndex
CREATE UNIQUE INDEX "Team_name_key" ON "Team"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Team_tag_key" ON "Team"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "Team_owner_id_key" ON "Team"("owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "LeagueOfLegendRoster_name_key" ON "LeagueOfLegendRoster"("name");

-- CreateIndex
CREATE UNIQUE INDEX "LeagueOfLegendRoster_roster_id_key" ON "LeagueOfLegendRoster"("roster_id");

-- CreateIndex
CREATE UNIQUE INDEX "CompositionLeagueOfLegendRoster_id_profil_player_key" ON "CompositionLeagueOfLegendRoster"("id_profil_player");

-- CreateIndex
CREATE UNIQUE INDEX "TournamentRegistration_id_roster_key" ON "TournamentRegistration"("id_roster");

-- CreateIndex
CREATE UNIQUE INDEX "Champion_riot_id_key" ON "Champion"("riot_id");

-- CreateIndex
CREATE UNIQUE INDEX "Champion_name_key" ON "Champion"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Champion_img_url_key" ON "Champion"("img_url");

-- AddForeignKey
ALTER TABLE "ProfilPlayer" ADD CONSTRAINT "ProfilPlayer_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfilPlayerLeagueOfLegend" ADD CONSTRAINT "ProfilPlayerLeagueOfLegend_id_profil_player_fkey" FOREIGN KEY ("id_profil_player") REFERENCES "ProfilPlayer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Roster" ADD CONSTRAINT "Roster_id_team_fkey" FOREIGN KEY ("id_team") REFERENCES "Team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeagueOfLegendRoster" ADD CONSTRAINT "LeagueOfLegendRoster_roster_id_fkey" FOREIGN KEY ("roster_id") REFERENCES "Roster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompositionLeagueOfLegendRoster" ADD CONSTRAINT "CompositionLeagueOfLegendRoster_id_profil_player_fkey" FOREIGN KEY ("id_profil_player") REFERENCES "ProfilPlayerLeagueOfLegend"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompositionLeagueOfLegendRoster" ADD CONSTRAINT "CompositionLeagueOfLegendRoster_id_roster_fkey" FOREIGN KEY ("id_roster") REFERENCES "LeagueOfLegendRoster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamJoinRequest" ADD CONSTRAINT "TeamJoinRequest_id_profil_player_fkey" FOREIGN KEY ("id_profil_player") REFERENCES "ProfilPlayer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamJoinRequest" ADD CONSTRAINT "TeamJoinRequest_id_team_fkey" FOREIGN KEY ("id_team") REFERENCES "Team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tournament" ADD CONSTRAINT "Tournament_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentRegistration" ADD CONSTRAINT "TournamentRegistration_id_roster_fkey" FOREIGN KEY ("id_roster") REFERENCES "Roster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TournamentRegistration" ADD CONSTRAINT "TournamentRegistration_id_tournament_fkey" FOREIGN KEY ("id_tournament") REFERENCES "Tournament"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_first_roster_fkey" FOREIGN KEY ("first_roster") REFERENCES "Roster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_second_roster_fkey" FOREIGN KEY ("second_roster") REFERENCES "Roster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_id_tournament_fkey" FOREIGN KEY ("id_tournament") REFERENCES "Tournament"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_winner_fkey" FOREIGN KEY ("winner") REFERENCES "Roster"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_loser_fkey" FOREIGN KEY ("loser") REFERENCES "Roster"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Game" ADD CONSTRAINT "Game_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "Match"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Game" ADD CONSTRAINT "Game_winner_fkey" FOREIGN KEY ("winner") REFERENCES "Roster"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Game" ADD CONSTRAINT "Game_loser_fkey" FOREIGN KEY ("loser") REFERENCES "Roster"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameLeagueOfLegend" ADD CONSTRAINT "GameLeagueOfLegend_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "Game"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pick" ADD CONSTRAINT "Pick_champion_id_fkey" FOREIGN KEY ("champion_id") REFERENCES "Champion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pick" ADD CONSTRAINT "Pick_roster_id_fkey" FOREIGN KEY ("roster_id") REFERENCES "LeagueOfLegendRoster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pick" ADD CONSTRAINT "Pick_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "GameLeagueOfLegend"("game_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ban" ADD CONSTRAINT "Ban_champion_id_fkey" FOREIGN KEY ("champion_id") REFERENCES "Champion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ban" ADD CONSTRAINT "Ban_roster_id_fkey" FOREIGN KEY ("roster_id") REFERENCES "LeagueOfLegendRoster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ban" ADD CONSTRAINT "Ban_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "GameLeagueOfLegend"("game_id") ON DELETE RESTRICT ON UPDATE CASCADE;
