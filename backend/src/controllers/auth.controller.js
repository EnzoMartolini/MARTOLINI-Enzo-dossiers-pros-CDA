import {
  registerService,
  loginService,
  refreshService,
  logoutService,
} from '../services/auth.service.js'

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 jours
}

export const register = async (req, res) => {
  try {
    const { username, email, password } = req.body
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'username, email et password requis' })
    }

    const { accessToken, refreshToken, user } = await registerService({ username, email, password })
    res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS)
    res.status(201).json({ accessToken, user })
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const login = async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ message: 'email et password requis' })
    }

    const ip = req.ip
    const { accessToken, refreshToken, user } = await loginService({ email, password, ip })
    res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS)
    res.status(200).json({ accessToken, user })
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const refresh = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken
    const { accessToken, user } = await refreshService(token)
    res.status(200).json({ accessToken, user })
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken
    await logoutService(token)
    res.clearCookie('refreshToken', COOKIE_OPTIONS)
    res.status(200).json({ message: 'Déconnecté' })
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}
