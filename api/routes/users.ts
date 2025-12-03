import express from 'express'
import { supabase } from '../lib/supabase.js'
import { authenticateToken, RequestWithUser } from '../middleware/auth.js'

const router = express.Router()

// Get user profile with stats
router.get('/profile', authenticateToken, async (req: RequestWithUser, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase not configured' })
    }
    const userId = req.user!.id

    // Get user basic info
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, email, username, role, total_points, current_streak, longest_streak, created_at')
      .eq('id', userId)
      .single()

    if (userError || !user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Get user's recent attempts
    const { data: recentAttempts } = await supabase
      .from('challenge_attempts')
      .select(`
        id,
        score,
        correct_answers,
        total_questions,
        completion_time,
        created_at,
        challenges!inner(id, title, category, difficulty)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10)

    // Get user's achievements
    const { data: userAchievements } = await supabase
      .from('user_achievements')
      .select(`
        earned_at,
        achievements!inner(id, name, description, icon_url, points_reward)
      `)
      .eq('user_id', userId)
      .order('earned_at', { ascending: false })

    // Calculate additional stats
    const { data: allAttempts } = await supabase
      .from('challenge_attempts')
      .select('score, correct_answers, total_questions, created_at')
      .eq('user_id', userId)

    const totalAttempts = allAttempts?.length || 0
    const totalCorrectAnswers = allAttempts?.reduce((sum, a) => sum + a.correct_answers, 0) || 0
    const totalQuestionsAnswered = allAttempts?.reduce((sum, a) => sum + a.total_questions, 0) || 0
    const averageScore = totalAttempts > 0 
      ? Math.round(allAttempts!.reduce((sum, a) => sum + a.score, 0) / totalAttempts)
      : 0
    const averageAccuracy = totalQuestionsAnswered > 0 
      ? Math.round((totalCorrectAnswers / totalQuestionsAnswered) * 100)
      : 0

    // Streak data
    const streakData = {
      current: user.current_streak,
      longest: user.longest_streak,
      isActive: user.current_streak > 0
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        totalPoints: user.total_points,
        memberSince: user.created_at
      },
      stats: {
        totalAttempts,
        averageScore,
        averageAccuracy,
        totalPoints: user.total_points,
        currentStreak: user.current_streak,
        longestStreak: user.longest_streak
      },
      streakData,
      recentAttempts: recentAttempts?.map((attempt: { id: string; score: number; correct_answers: number; total_questions: number; completion_time: number; created_at: string; challenges: Array<{ id: string; title: string; category: string; difficulty: string }> | { id: string; title: string; category: string; difficulty: string } }) => ({
        id: attempt.id,
        score: attempt.score,
        correctAnswers: attempt.correct_answers,
        totalQuestions: attempt.total_questions,
        completionTime: attempt.completion_time,
        createdAt: attempt.created_at,
        challenge: (() => {
          const c = Array.isArray(attempt.challenges) ? attempt.challenges[0] : attempt.challenges
          return {
            id: c?.id as string,
            title: c?.title as string,
            category: c?.category as string,
            difficulty: c?.difficulty as string
          }
        })()
      })) || [],
      achievements: userAchievements?.map((ua: { earned_at: string; achievements: Array<{ id: string; name: string; description: string; icon_url: string | null; points_reward: number }> | { id: string; name: string; description: string; icon_url: string | null; points_reward: number } }) => {
        const a = Array.isArray(ua.achievements) ? ua.achievements[0] : ua.achievements
        return {
          id: a?.id as string,
          name: a?.name as string,
          description: a?.description as string,
          iconUrl: (a?.icon_url as string | null) ?? null,
          pointsReward: a?.points_reward as number,
          earnedAt: ua.earned_at
        }
      }) || []
    })
  } catch (error) {
    console.error('Get user profile error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Update user profile
router.put('/profile', authenticateToken, async (req: RequestWithUser, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase not configured' })
    }
    const userId = req.user!.id
    const { username } = req.body

    if (!username || username.trim().length < 3) {
      return res.status(400).json({ error: 'Username must be at least 3 characters long' })
    }

    // Check if username is already taken by another user
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('username', username.trim())
      .neq('id', userId)
      .single()

    if (existingUser) {
      return res.status(409).json({ error: 'Username is already taken' })
    }

    // Update user profile
    const { data: updatedUser, error } = await supabase
      .from('users')
      .update({ username: username.trim(), updated_at: new Date().toISOString() })
      .eq('id', userId)
      .select('id, email, username, role, total_points, current_streak, longest_streak, created_at, updated_at')
      .single()

    if (error) {
      console.error('Error updating user profile:', error)
      return res.status(500).json({ error: 'Failed to update profile' })
    }

    res.json({
      user: updatedUser,
      message: 'Profile updated successfully'
    })
  } catch (error) {
    console.error('Update user profile error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Get user's game history
router.get('/history', authenticateToken, async (req: RequestWithUser, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase not configured' })
    }
    const userId = req.user!.id
    const { page = 1, limit = 20 } = req.query

    const offset = (Number(page) - 1) * Number(limit)

    const { data: attempts, error } = await supabase
      .from('challenge_attempts')
      .select(`
        id,
        score,
        correct_answers,
        total_questions,
        completion_time,
        created_at,
        challenges!inner(id, title, category, difficulty, is_daily, challenge_date)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + Number(limit) - 1)

    if (error) {
      console.error('Error fetching user history:', error)
      return res.status(500).json({ error: 'Failed to fetch history' })
    }

    const { count } = await supabase
      .from('challenge_attempts')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    const totalPages = Math.ceil((count || 0) / Number(limit))

    res.json({
      history: attempts?.map((attempt: { id: string; score: number; correct_answers: number; total_questions: number; completion_time: number; created_at: string; challenges: Array<{ id: string; title: string; category: string; difficulty: string; is_daily: boolean; challenge_date: string }> | { id: string; title: string; category: string; difficulty: string; is_daily: boolean; challenge_date: string } }) => ({
        id: attempt.id,
        score: attempt.score,
        correctAnswers: attempt.correct_answers,
        totalQuestions: attempt.total_questions,
        completionTime: attempt.completion_time,
        accuracy: Math.round((attempt.correct_answers / attempt.total_questions) * 100),
        createdAt: attempt.created_at,
        challenge: (() => {
          const c = Array.isArray(attempt.challenges) ? attempt.challenges[0] : attempt.challenges
          return {
            id: c?.id,
            title: c?.title,
            category: c?.category,
            difficulty: c?.difficulty,
            isDaily: c?.is_daily,
            challengeDate: c?.challenge_date
          }
        })()
      })) || [],
      pagination: {
        page: Number(page),
        limit: Number(limit),
        totalPages,
        totalItems: count || 0
      }
    })
  } catch (error) {
    console.error('Get user history error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
