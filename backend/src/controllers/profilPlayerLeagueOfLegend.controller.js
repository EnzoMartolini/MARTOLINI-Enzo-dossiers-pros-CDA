import { createProfilPlayerLeagueOfLegendService, getProfilPlayerLeagueOfLegendService, getProfilPlayerLeagueOfLegendServiceById, updateProfilPlayerLeagueOfLegendService, deleteProfilPlayerLeagueOfLegendService } from '../services/profilPlayerLeagueOfLegend.service.js';

export const createProfilPlayerLeagueOfLegend = async (req, res) => {
  try {
    const profilPlayer = await createProfilPlayerLeagueOfLegendService(req.body);
    res.status(201).json(profilPlayer);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const getProfilPlayerLeagueOfLegendById = async (req, res) => {

  try {
    const profilPlayer = await getProfilPlayerLeagueOfLegendServiceById({
      profilPlayerId: parseInt(req.params.id)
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

export const getProfilPlayer = async (req, res) => {
  try {
    const players = await getProfilPlayerLeagueOfLegendService({
      search: req.query
    });
    res.status(200).json(players)
  } catch (error) {
    
  }
} 