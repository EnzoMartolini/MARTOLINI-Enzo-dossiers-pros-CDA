export const MOCK_USER = {
  username: "hugomoreskh",
  firstName: "Hugo",
  lastName: "Moreskh",
  email: "hugo.moreskh@laplateforme.io",
  createdAt: "2024-11-15",
  stats: {
    tournamentsPlayed: 8,
    wins: 3,
    topFinish: 2,
  },
}

export const MOCK_TEAM = {
  name: "Team Alpha",
  tag: "ALPH",
  captain: "hugomoreskh",
  isCaptain: true,
  isLookingForPlayers: true,
  createdAt: "2024-12-01",
  players: [
    { username: "hugomoreskh", role: "Mid",        isSubstitute: false },
    { username: "TopLaner99",  role: "Top",        isSubstitute: false },
    { username: "JungleKing",  role: "Jungle",     isSubstitute: false },
    { username: "ADCarryGG",   role: "ADC",        isSubstitute: false },
    { username: "SupportGod",  role: "Support",    isSubstitute: false },
    { username: "BenchWarmer", role: "Remplaçant", isSubstitute: true  },
  ],
  // Demandes reçues (visible seulement pour le capitaine)
  pendingRequests: [
    { id: 1, username: "FastMidLaner", role: "Mid",    requestedAt: "2025-03-10T14:22:00" },
    { id: 2, username: "JunglePro",    role: "Jungle", requestedAt: "2025-03-11T09:05:00" },
  ],
}

// Demandes envoyées par l'utilisateur vers d'autres équipes
// (vide si l'utilisateur est capitaine / déjà dans une équipe)
export const MOCK_MY_REQUESTS = []

// Inscriptions de l'équipe aux tournois
export const MOCK_REGISTRATIONS = [
  { tournamentId: 5, tournamentName: "Rift Cup #2",  status: "PENDING",   registeredAt: "2025-04-15T10:00:00" },
]
