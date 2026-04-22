// Liste de termes inappropriés en plusieurs langues (FR, EN, ES, DE, IT, PT)
const BLOCKED = [
  // FR
  "merde","putain","connard","connasse","salope","pute","enculé","enculer","fils de pute",
  "batard","bâtard","con","conne","fdp","pd","ntm","tg","va te faire","nique","niquer",
  "grosse pute","ta mère","tamere","pédé","pede","raciste","nazi","nazisme",
  // EN
  "fuck","shit","bitch","asshole","bastard","cunt","dick","nigger","nigga","fag","faggot",
  "slut","whore","damn","cock","pussy","retard","kys","kill yourself",
  // ES
  "puta","coño","joder","mierda","pendejo","cabron","cabrón","maricon","maricón","hostia",
  // DE
  "scheiße","scheisse","hurensohn","wichser","arschloch","ficken","verdammt",
  // IT
  "cazzo","vaffanculo","stronzo","figlio di puttana","porca","merda",
  // PT
  "porra","caralho","filha da puta","merda","viado","buceta",
  // Tags connus offensants (abréviations)
  "kkk","ss","fap","sex","xxx","wtf","fuk","fck","cnt","ass","anus","shit","dick","cock",
]

// Normalise le texte (minuscules, retire accents)
function normalize(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
}

export function containsProfanity(value) {
  const norm = normalize(value)
  return BLOCKED.some((word) => norm.includes(normalize(word)))
}
