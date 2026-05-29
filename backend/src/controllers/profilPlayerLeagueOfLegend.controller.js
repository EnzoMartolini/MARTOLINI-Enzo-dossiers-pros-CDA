import { createProfilPlayerLeagueOfLegendService, findProfilPlayerLeagueOfLegendService, updateProfilPlayerLeagueOfLegendService, deleteProfilPlayerLeagueOfLegendService, listProfilPlayerLeagueOfLegendService } from '../services/profilPlayerLeagueOfLegend.service.js';

export const createProfilPlayerLeagueOfLegend = async (req, res) => {
  try {
    const profilPlayer = await createProfilPlayerLeagueOfLegendService(req.body);
    res.status(201).json(profilPlayer);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const findProfilPlayerLeagueOfLegend = async (req, res) => {
  try {
    const profilPlayer = await findProfilPlayerLeagueOfLegendService({
      userId: req.query.userId ? parseInt(req.query.userId) : undefined,
      profilPlayerId: req.query.profilPlayerId ? parseInt(req.query.profilPlayerId) : undefined,
    });
    res.status(200).json(profilPlayer);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const updateProfilPlayerLeagueOfLegend = async (req, res) => {
  try {
    const profilPlayer = await updateProfilPlayerLeagueOfLegendService({
      profilPlayerId: parseInt(req.params.id),
      data: req.body,
    });
    res.status(200).json(profilPlayer);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteProfilPlayerLeagueOfLegend = async (req, res) => {
  try {
    const profilPlayer = await deleteProfilPlayerLeagueOfLegendService({
      profilPlayerId: parseInt(req.params.id),
    });
    res.status(200).json(profilPlayer);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const listProfilPlayer = async (req, res) => {
  try {
    const players = await listProfilPlayerLeagueOfLegendService({
      search: req.query
    });
    res.status(200).json(players)
  } catch (error) {
    
  }
} 