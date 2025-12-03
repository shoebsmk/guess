import express from 'express'
import { supabase } from '../lib/supabase.js'
import { getRedisClient } from '../lib/redis.js'

const router = express.Router()

// Get leaderboard for a specific period
router.get('/:period', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase not configured' })
    }
    const { period } = req.params
    const { limit = 100 } = req.query

    if (!['daily', 'weekly', 'all-time'].includes(period)) {
      return res.status(400).json({ error: 'Invalid period. Must be daily, weekly, or all-time' })
    }

    let rankings: Array<{
      rank: number
      userId: string
      username: string
      totalPoints: number
      score: number
      period: 'daily' | 'weekly' | 'all-time'
    }> = []

    if (period === 'daily') {
      const today = new Date().toISOString().split('T')[0]
      const cacheKey = `leaderboard:daily:${today}`
      
      // Try to get from Redis cache first
      try {
        const redisClient = getRedisClient()
        if (!redisClient) {
          throw new Error('Redis not configured')
        }
        const cachedRankings = await redisClient.zRangeWithScores(cacheKey, 0, Number(limit) - 1, { REV: true })
        
        if (cachedRankings.length > 0) {
          // Get user details for the cached rankings
          const userIds = cachedRankings.map(r => String(r.value))
          const { data: users } = await supabase
            .from('users')
            .select('id, username, total_points')
            .in('id', userIds)
          
          const userMap = new Map(users?.map(u => [u.id, u]) || [])
          
          rankings = cachedRankings.map((ranking, index) => ({
            rank: index + 1,
            userId: String(ranking.value),
            username: userMap.get(String(ranking.value))?.username || 'Unknown',
            totalPoints: userMap.get(String(ranking.value))?.total_points || 0,
            score: typeof ranking.score === 'number' ? ranking.score : Number(ranking.score),
            period: 'daily'
          }))
        }
      } catch (redisError) {
        console.error('Redis error, falling back to database:', redisError)
      }
      
      // If no cache or Redis failed, get from database
      if (rankings.length === 0) {
        const { data: attempts } = await supabase
          .from('challenge_attempts')
          .select(`
            user_id,
            score,
            created_at,
            users!inner(id, username, total_points)
          `)
          .gte('created_at', `${today}T00:00:00Z`)
          .lt('created_at', `${today}T23:59:59Z`)
          .order('score', { ascending: false })
          .limit(Number(limit))

        if (attempts) {
          rankings = attempts.map((attempt, index) => {
            const u = Array.isArray(attempt.users) ? attempt.users[0] : attempt.users
            return {
              rank: index + 1,
              userId: attempt.user_id,
              username: u?.username ?? 'Unknown',
              totalPoints: u?.total_points ?? 0,
              score: attempt.score,
              period: 'daily'
            }
          })
        }
      }
    } else if (period === 'weekly') {
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      
      const { data: attempts } = await supabase
        .from('challenge_attempts')
        .select(`
          user_id,
          score,
          created_at,
          users!inner(id, username, total_points)
        `)
        .gte('created_at', weekAgo.toISOString())
        .order('score', { ascending: false })
        .limit(Number(limit))

      if (attempts) {
        rankings = attempts.map((attempt, index) => {
          const u = Array.isArray(attempt.users) ? attempt.users[0] : attempt.users
          return {
            rank: index + 1,
            userId: attempt.user_id,
            username: u?.username ?? 'Unknown',
            totalPoints: u?.total_points ?? 0,
            score: attempt.score,
            period: 'weekly'
          }
        })
      }
    } else { // all-time
      const { data: users } = await supabase
        .from('users')
        .select('id, username, total_points, created_at')
        .order('total_points', { ascending: false })
        .limit(Number(limit))

      if (users) {
        rankings = users.map((user, index) => ({
          rank: index + 1,
          userId: user.id,
          username: user.username,
          totalPoints: user.total_points,
          score: user.total_points, // For all-time, score is total points
          period: 'all-time'
        }))
      }
    }

    res.json({
      rankings,
      period,
      limit: Number(limit)
    })
  } catch (error) {
    console.error('Get leaderboard error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Get user rank
router.get('/user/:userId/rank', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase not configured' })
    }
    const { userId } = req.params
    const { period = 'all-time' } = req.query

    if (!['daily', 'weekly', 'all-time'].includes(period as string)) {
      return res.status(400).json({ error: 'Invalid period' })
    }

    let userRank = null

    if (period === 'all-time') {
      // Get user rank based on total points
      const { data: user } = await supabase
        .from('users')
        .select('username, total_points')
        .eq('id', userId)
        .single()

      if (user) {
        const { count } = await supabase
          .from('users')
          .select('*', { count: 'exact', head: true })
          .gt('total_points', user.total_points)

        userRank = {
          rank: (count || 0) + 1,
          username: user.username,
          totalPoints: user.total_points,
          score: user.total_points
        }
      }
    } else {
      // For daily/weekly, we need to calculate based on attempts
      const { data: userAttempts } = await supabase
        .from('challenge_attempts')
        .select('score, created_at')
        .eq('user_id', userId)

      if (userAttempts && userAttempts.length > 0) {
        let totalScore = 0
        let relevantAttempts = userAttempts

        if (period === 'daily') {
          const today = new Date().toISOString().split('T')[0]
          relevantAttempts = userAttempts.filter(a => 
            a.created_at >= `${today}T00:00:00Z` && 
            a.created_at <= `${today}T23:59:59Z`
          )
          totalScore = relevantAttempts.reduce((sum, a) => sum + a.score, 0)
        } else if (period === 'weekly') {
          const weekAgo = new Date()
          weekAgo.setDate(weekAgo.getDate() - 7)
          relevantAttempts = userAttempts.filter(a => a.created_at >= weekAgo.toISOString())
          totalScore = relevantAttempts.reduce((sum, a) => sum + a.score, 0)
        }

        if (relevantAttempts.length > 0) {
          const { data: user } = await supabase
            .from('users')
            .select('username')
            .eq('id', userId)
            .single()

          userRank = {
            rank: null, // Would need complex query to get exact rank
            username: user?.username || 'Unknown',
            totalScore,
            attempts: relevantAttempts.length
          }
        }
      }
    }

    res.json({
      userRank,
      period
    })
  } catch (error) {
    console.error('Get user rank error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
