import { getAdminStatsService } from '../services/admin.service.js'
import { prisma } from '../../prisma/prisma.js'

function isAdmin(req, res) {
  if (req.user?.role !== 'ADMIN') {
    res.status(403).json({ message: 'Accès réservé aux administrateurs' })
    return false
  }
  return true
}

export const getAdminStats = async (req, res) => {
  try {
    if (!isAdmin(req, res)) return
    res.json(await getAdminStatsService())
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

export const adminDeleteUser = async (req, res) => {
  try {
    if (!isAdmin(req, res)) return
    const id = parseInt(req.params.id)
    if (id === req.user.id) return res.status(400).json({ message: 'Impossible de se supprimer soi-même' })
    await prisma.user.delete({ where: { id } })
    res.json({ message: 'Utilisateur supprimé' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

export const adminUpdateUserRole = async (req, res) => {
  try {
    if (!isAdmin(req, res)) return
    const id = parseInt(req.params.id)
    const { role } = req.body
    if (!['PLAYER', 'ADMIN'].includes(role)) return res.status(400).json({ message: 'Rôle invalide' })
    if (id === req.user.id) return res.status(400).json({ message: 'Impossible de modifier son propre rôle' })
    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, username: true, role: true },
    })
    res.json(user)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

export const adminDeleteTeam = async (req, res) => {
  try {
    if (!isAdmin(req, res)) return
    const id = parseInt(req.params.id)
    await prisma.team.delete({ where: { id } })
    res.json({ message: 'Équipe supprimée' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

export const adminDeleteTournament = async (req, res) => {
  try {
    if (!isAdmin(req, res)) return
    const id = parseInt(req.params.id)
    await prisma.tournament.delete({ where: { id } })
    res.json({ message: 'Tournoi supprimé' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

export const adminCancelTournament = async (req, res) => {
  try {
    if (!isAdmin(req, res)) return
    const id = parseInt(req.params.id)
    const t = await prisma.tournament.findUnique({ where: { id } })
    if (!t) return res.status(404).json({ message: 'Tournoi introuvable' })
    if (t.status === 'FINISHED') return res.status(400).json({ message: 'Impossible d\'annuler un tournoi terminé' })
    if (t.status === 'CANCELLED') return res.status(400).json({ message: 'Tournoi déjà annulé' })
    const updated = await prisma.tournament.update({ where: { id }, data: { status: 'CANCELLED' } })
    res.json(updated)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}
