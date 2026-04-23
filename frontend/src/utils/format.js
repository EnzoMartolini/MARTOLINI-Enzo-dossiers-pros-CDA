/**
 * Formate une date ISO en date courte française (ex: "10 janv. 2025").
 * @param {string} iso
 * @returns {string}
 */
export function formatDate(iso) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
  })
}

/**
 * Formate une date ISO en date+heure française (ex: "10 avr. 2025 à 14:30").
 * @param {string} iso
 * @returns {string}
 */
export function formatDateTime(iso) {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  })
}
