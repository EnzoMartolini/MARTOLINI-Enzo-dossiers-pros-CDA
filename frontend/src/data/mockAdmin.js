// ── Statistiques globales ──────────────────────────────────────────────────────
export const ADMIN_STATS = {
  totalUsers:        47,
  activeTeams:       12,
  ongoingTournaments: 3,
  totalMatches:      128,
  bannedUsers:        2,
  pendingRequests:    5,
}

// ── Utilisateurs ───────────────────────────────────────────────────────────────
export const MOCK_ALL_USERS = [
  { id: 1,  username: "hugomoreskh",  email: "hugo.moreskh@laplateforme.io", riotName: "ShadowRift#EUW1",   role: "admin", status: "active", team: "Team Alpha",   createdAt: "2024-11-15" },
  { id: 2,  username: "PhoenixRise",  email: "phoenix@riftarena.gg",         riotName: "PhoenixRise#EUW1",  role: "user",  status: "active", team: "Team Phoenix",  createdAt: "2024-12-01" },
  { id: 3,  username: "NeonHowl",     email: "neon@riftarena.gg",            riotName: "NeonHowl#2345",     role: "user",  status: "active", team: "Neon Wolves",   createdAt: "2024-12-10" },
  { id: 4,  username: "IronCap",      email: "iron@riftarena.gg",            riotName: "IronCap#EUW1",      role: "user",  status: "active", team: "Iron Vanguard", createdAt: "2025-01-05" },
  { id: 5,  username: "ThunderR",     email: "thunder@riftarena.gg",         riotName: "ThunderR#EUW",      role: "user",  status: "active", team: "Storm Riders",  createdAt: "2025-01-12" },
  { id: 6,  username: "VoidMid",      email: "void@riftarena.gg",            riotName: "VoidMid#EU",        role: "user",  status: "banned", team: null,            createdAt: "2025-01-20" },
  { id: 7,  username: "ShadowX",      email: "shadow@riftarena.gg",          riotName: "ShadowX#EUW1",      role: "user",  status: "active", team: null,            createdAt: "2025-02-01" },
  { id: 8,  username: "ArcaneKing",   email: "arcane@riftarena.gg",          riotName: "ArcaneKing#1337",   role: "user",  status: "active", team: null,            createdAt: "2025-02-14" },
  { id: 9,  username: "BlazeMid",     email: "blaze@riftarena.gg",           riotName: "BlazeMid#EUW1",     role: "user",  status: "banned", team: null,            createdAt: "2025-02-20" },
  { id: 10, username: "DriftQueen",   email: "drift@riftarena.gg",           riotName: "DriftQueen#EUW",    role: "user",  status: "active", team: null,            createdAt: "2025-03-01" },
  { id: 11, username: "GoldRush",     email: "gold@riftarena.gg",            riotName: "GoldRush#1234",     role: "user",  status: "active", team: null,            createdAt: "2025-03-10" },
  { id: 12, username: "NexusBreak",   email: "nexus@riftarena.gg",           riotName: "NexusBreak#EUW",    role: "user",  status: "active", team: null,            createdAt: "2025-03-15" },
]

// ── Équipes ───────────────────────────────────────────────────────────────────
export const MOCK_ALL_TEAMS = [
  { id: 1, name: "Team Alpha",   tag: "ALPH", captain: "hugomoreskh", memberCount: 6, tournamentsPlayed: 3, status: "active" },
  { id: 2, name: "Team Phoenix", tag: "PHX",  captain: "PhoenixRise", memberCount: 3, tournamentsPlayed: 5, status: "active" },
  { id: 3, name: "Neon Wolves",  tag: "NWF",  captain: "NeonHowl",    memberCount: 4, tournamentsPlayed: 2, status: "active" },
  { id: 4, name: "Iron Vanguard",tag: "IVG",  captain: "IronCap",     memberCount: 2, tournamentsPlayed: 1, status: "active" },
  { id: 5, name: "Storm Riders", tag: "STR",  captain: "ThunderR",    memberCount: 4, tournamentsPlayed: 4, status: "active" },
  { id: 6, name: "Arcane Order", tag: "ARC",  captain: "ArcaneKing",  memberCount: 5, tournamentsPlayed: 0, status: "active" },
  { id: 7, name: "Void Seekers", tag: "VSK",  captain: "VoidHunter",  memberCount: 3, tournamentsPlayed: 1, status: "active" },
]

// ── Inscriptions en attente (organisateur doit valider) ───────────────────────
export const MOCK_PENDING_REGISTRATIONS = [
  { id: 1, tournamentId: 5,  tournamentName: "Rift Cup #2",   teamName: "Team Alpha",    teamTag: "ALPH", captain: "hugomoreskh", requestedAt: "2025-04-15T10:00:00" },
  { id: 2, tournamentId: 9,  tournamentName: "Platinum Open", teamName: "Storm Riders",  teamTag: "STR",  captain: "ThunderR",    requestedAt: "2025-04-16T14:30:00" },
  { id: 3, tournamentId: 9,  tournamentName: "Platinum Open", teamName: "Arcane Order",  teamTag: "ARC",  captain: "ArcaneKing",  requestedAt: "2025-04-17T09:15:00" },
  { id: 4, tournamentId: 13, tournamentName: "Spring Clash",  teamName: "Neon Wolves",   teamTag: "NWF",  captain: "NeonHowl",    requestedAt: "2025-04-17T11:00:00" },
  { id: 5, tournamentId: 13, tournamentName: "Spring Clash",  teamName: "Iron Vanguard", teamTag: "IVG",  captain: "IronCap",     requestedAt: "2025-04-18T08:45:00" },
]

// ── Log d'activité récente ─────────────────────────────────────────────────────
export const ACTIVITY_LOG = [
  { id: 1, type: "user_join",     message: "NexusBreak a créé un compte",          date: "2025-03-15T10:00:00" },
  { id: 2, type: "team_created",  message: "Arcane Order [ARC] a été créée",        date: "2025-03-12T15:30:00" },
  { id: 3, type: "tournament",    message: "Spring Clash est maintenant ouvert",    date: "2025-03-10T09:00:00" },
  { id: 4, type: "user_ban",      message: "BlazeMid a été banni",                  date: "2025-02-20T14:00:00" },
  { id: 5, type: "match",         message: "Finale de Gold Series S1 terminée",     date: "2025-02-01T22:00:00" },
  { id: 6, type: "user_ban",      message: "VoidMid a été banni",                   date: "2025-01-20T16:00:00" },
]
