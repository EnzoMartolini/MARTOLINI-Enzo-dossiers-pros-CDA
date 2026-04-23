const ROLE_ICON_URLS = {
  Top:     "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-champ-select/global/default/svg/position-top.svg",
  Jungle:  "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-champ-select/global/default/svg/position-jungle.svg",
  Mid:     "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-champ-select/global/default/svg/position-middle.svg",
  ADC:     "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-champ-select/global/default/svg/position-bottom.svg",
  Support: "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-champ-select/global/default/svg/position-utility.svg",
}

/**
 * Affiche l'icône de rôle League of Legends officielle.
 * Les SVGs sont blancs — ils s'adaptent au contexte via className/style.
 *
 * @param {string}  role      - "Top" | "Jungle" | "Mid" | "ADC" | "Support"
 * @param {string}  className - classes Tailwind pour la taille (défaut : w-4 h-4)
 * @param {object}  style     - styles inline supplémentaires (ex. filtre couleur)
 */
export default function RoleIcon({ role, className = "w-4 h-4", style }) {
  const src = ROLE_ICON_URLS[role]
  if (!src) return null
  return (
    <img
      src={src}
      alt={role}
      className={className}
      style={style}
      draggable={false}
    />
  )
}
