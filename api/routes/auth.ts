import express from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { supabase } from '../lib/supabase.js'
import { authenticateToken, generateTokens, RequestWithUser, UserClaims } from '../middleware/auth.js'

const router = express.Router()

// Register new user
router.post('/register', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase not configured' })
    }
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ error: 'Server missing JWT secret' })
    }
    const { email, password, username } = req.body

    if (!email || !password || !username) {
      return res.status(400).json({ error: 'Email, password, and username are required' })
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' })
    }

    // Check if user already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .or(`email.eq.${email},username.eq.${username}`)
      .single()

    if (existingUser) {
      return res.status(409).json({ error: 'User with this email or username already exists' })
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12)

    // Create user
    const { data: user, error } = await supabase
      .from('users')
      .insert([{
        email,
        username,
        password_hash: passwordHash
      }])
      .select()
      .single()

    if (error) {
      console.error('Error creating user:', error)
      return res.status(500).json({ error: 'Failed to create user' })
    }

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user)

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username
      },
      token: accessToken,
      refreshToken
    })
  } catch (error) {
    console.error('Registration error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Login user
router.post('/login', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase not configured' })
    }
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ error: 'Server missing JWT secret' })
    }
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    // Find user by email
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single()

    if (error || !user) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash)
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user)

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role
      },
      token: accessToken,
      refreshToken
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Refresh token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required' })
    }

    try {
      if (!process.env.JWT_SECRET) {
        return res.status(500).json({ error: 'Server missing JWT secret' })
      }
      const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET!) as UserClaims
      
      // Generate new tokens
      const { accessToken, refreshToken: newRefreshToken } = generateTokens(decoded)

      res.json({
        token: accessToken,
        refreshToken: newRefreshToken
      })
    } catch {
      return res.status(403).json({ error: 'Invalid refresh token' })
    }
  } catch (error) {
    console.error('Token refresh error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Logout (optional - mainly for client-side token cleanup)
router.post('/logout', authenticateToken, (req, res) => {
  // In a more complex setup, you might want to blacklist tokens here
  res.json({ message: 'Logged out successfully' })
})

// Get current user
router.get('/me', authenticateToken, async (req: RequestWithUser, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase not configured' })
    }
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, username, role, total_points, current_streak, longest_streak, created_at')
      .eq('id', req.user!.id)
      .single()

    if (error || !user) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.json({ user })
  } catch (error) {
    console.error('Get user error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
