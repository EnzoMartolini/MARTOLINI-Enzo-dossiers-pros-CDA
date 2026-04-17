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
  createdAt: "2024-12-01",
  players: [
    { username: "TopLaner99",  role: "Top",        isSubstitute: false },
    { username: "JungleKing",  role: "Jungle",     isSubstitute: false },
    { username: "hugomoreskh", role: "Mid",         isSubstitute: false },
    { username: "ADCarryGG",   role: "ADC",         isSubstitute: false },
    { username: "SupportGod",  role: "Support",     isSubstitute: false },
    { username: "BenchWarmer", role: "Remplaçant",  isSubstitute: true  },
  ],
}
