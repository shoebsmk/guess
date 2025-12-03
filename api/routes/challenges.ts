import express from 'express'
import { supabase } from '../lib/supabase.js'
import { authenticateToken, RequestWithUser } from '../middleware/auth.js'
import { getRedisClient } from '../lib/redis.js'

const router = express.Router()

// Get daily challenge
router.get('/daily', authenticateToken, async (req: RequestWithUser, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase not configured' })
    }
    const today = new Date().toISOString().split('T')[0]
    
    // Get today's daily challenge
    const { data: challenge, error: challengeError } = await supabase
      .from('challenges')
      .select(`
        *,
        questions (
          *,
          answers (*)
        )
      `)
      .eq('is_daily', true)
      .eq('challenge_date', today)
      .single()

    if (challengeError || !challenge) {
      return res.status(404).json({ error: 'Daily challenge not found' })
    }

    // Check if user has already attempted this challenge today
    const { data: existingAttempt } = await supabase
      .from('challenge_attempts')
      .select('id, score, created_at')
      .eq('user_id', req.user!.id)
      .eq('challenge_id', challenge.id)
      .gte('created_at', `${today}T00:00:00Z`)
      .single()

  res.json({
      challenge: {
        id: challenge.id,
        title: challenge.title,
        description: challenge.description,
        category: challenge.category,
        difficulty: challenge.difficulty,
        time_limit: challenge.time_limit,
        questions: (challenge.questions as Array<{ id: string; question_text: string; question_type: string; order_index: number; points_value: number; answers: Array<{ id: string; answer_text: string; order_index: number }> }>).map((q) => ({
          id: q.id,
          question_text: q.question_text,
          question_type: q.question_type,
          order_index: q.order_index,
          points_value: q.points_value,
          answers: (q.answers as Array<{ id: string; answer_text: string; order_index: number }>).map((a) => ({
            id: a.id,
            answer_text: a.answer_text,
            order_index: a.order_index
          }))
        }))
      },
      userAttempt: existingAttempt ? {
        id: existingAttempt.id,
        score: existingAttempt.score,
        completedAt: existingAttempt.created_at
      } : null
    })
  } catch (error) {
    console.error('Get daily challenge error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Guest daily challenge (limited, no attempt state)
  router.get('/daily/guest', async (req, res) => {
    try {
      if (!supabase) {
        return res.status(500).json({ error: 'Supabase not configured' })
      }
    const today = new Date().toISOString().split('T')[0]

    const { data: challenge, error: challengeError } = await supabase
      .from('challenges')
      .select(`
        *,
        questions (
          *,
          answers (*)
        )
      `)
      .eq('is_daily', true)
      .eq('challenge_date', today)
      .single()

      if (challengeError || !challenge) {
        return res.json({
          challenge: {
            id: 'guest-default',
            title: 'Guest Trivia',
            description: 'Quick guest challenge',
            category: 'general',
            difficulty: 'easy',
            time_limit: 5,
            questions: [
              {
                id: 'q1',
                question_text: 'Which planet is known as the Red Planet?',
                question_type: 'multiple_choice',
                order_index: 1,
                points_value: 10,
                answers: [
                  { id: 'a1', answer_text: 'Mars', order_index: 1 },
                  { id: 'a2', answer_text: 'Venus', order_index: 2 },
                  { id: 'a3', answer_text: 'Jupiter', order_index: 3 },
                  { id: 'a4', answer_text: 'Saturn', order_index: 4 }
                ]
              },
              {
                id: 'q2',
                question_text: 'What is the capital of France?',
                question_type: 'multiple_choice',
                order_index: 2,
                points_value: 10,
                answers: [
                  { id: 'b1', answer_text: 'Paris', order_index: 1 },
                  { id: 'b2', answer_text: 'Rome', order_index: 2 },
                  { id: 'b3', answer_text: 'Berlin', order_index: 3 },
                  { id: 'b4', answer_text: 'Madrid', order_index: 4 }
                ]
              },
              {
                id: 'q3',
                question_text: 'How many continents are there?',
                question_type: 'multiple_choice',
                order_index: 3,
                points_value: 10,
                answers: [
                  { id: 'c1', answer_text: '7', order_index: 1 },
                  { id: 'c2', answer_text: '6', order_index: 2 },
                  { id: 'c3', answer_text: '5', order_index: 3 },
                  { id: 'c4', answer_text: '8', order_index: 4 }
                ]
              },
              {
                id: 'q4',
                question_text: 'What gas do plants absorb from the atmosphere?',
                question_type: 'multiple_choice',
                order_index: 4,
                points_value: 10,
                answers: [
                  { id: 'd1', answer_text: 'Carbon Dioxide', order_index: 1 },
                  { id: 'd2', answer_text: 'Oxygen', order_index: 2 },
                  { id: 'd3', answer_text: 'Nitrogen', order_index: 3 },
                  { id: 'd4', answer_text: 'Hydrogen', order_index: 4 }
                ]
              },
              {
                id: 'q5',
                question_text: 'Which ocean is the largest?',
                question_type: 'multiple_choice',
                order_index: 5,
                points_value: 10,
                answers: [
                  { id: 'e1', answer_text: 'Pacific Ocean', order_index: 1 },
                  { id: 'e2', answer_text: 'Atlantic Ocean', order_index: 2 },
                  { id: 'e3', answer_text: 'Indian Ocean', order_index: 3 },
                  { id: 'e4', answer_text: 'Arctic Ocean', order_index: 4 }
                ]
              }
            ]
          }
        })
      }

    // Limit to first 5 questions for guest
    const limitedQuestions = ((challenge.questions || []) as Array<{ id: string; question_text: string; question_type: string; order_index: number; points_value: number; answers: Array<{ id: string; answer_text: string; order_index: number }> }>)
      .sort((a, b) => a.order_index - b.order_index)
      .slice(0, 5)

    res.json({
      challenge: {
        id: challenge.id,
        title: challenge.title,
        description: challenge.description,
        category: challenge.category,
        difficulty: challenge.difficulty,
        time_limit: challenge.time_limit,
        questions: limitedQuestions.map((q) => ({
          id: q.id,
          question_text: q.question_text,
          question_type: q.question_type,
          order_index: q.order_index,
          points_value: q.points_value,
          answers: ((q.answers || []) as Array<{ id: string; answer_text: string; order_index: number }>).map((a) => ({
            id: a.id,
            answer_text: a.answer_text,
            order_index: a.order_index
          }))
        }))
      }
    })
  } catch (error) {
    console.error('Get guest challenge error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Submit challenge attempt
router.post('/:challengeId/attempt', authenticateToken, async (req: RequestWithUser, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase not configured' })
    }
    const { challengeId } = req.params
    const { answers, completionTime } = req.body

    if (!answers || !Array.isArray(answers) || !completionTime) {
      return res.status(400).json({ error: 'Answers array and completion time are required' })
    }

    // Get challenge details
    const { data: challenge } = await supabase
      .from('challenges')
      .select('id, time_limit, difficulty')
      .eq('id', challengeId)
      .single()

    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' })
    }

    // Validate completion time
    if (completionTime > challenge.time_limit * 60) {
      return res.status(400).json({ error: 'Completion time exceeds time limit' })
    }

    // Get all questions and answers for this challenge
    const { data: questions } = await supabase
      .from('questions')
      .select(`
        *,
        answers (*)
      `)
      .eq('challenge_id', challengeId)
      .order('order_index')

    if (!questions || questions.length === 0) {
      return res.status(404).json({ error: 'No questions found for this challenge' })
    }

    // Calculate score and validate answers
    let correctAnswers = 0
    let totalPoints = 0
    const userAnswersData: Array<{ question_id: string; selected_answer_id: string | null; is_correct: boolean; time_spent: number }> = []

    for (const question of questions as Array<{ id: string; points_value: number; answers: Array<{ id: string; is_correct?: boolean }> }>) {
      const userAnswer = (answers as Array<{ questionId: string; selectedAnswerId: string | null; timeSpent: number }>).find((a) => a.questionId === question.id)
      const correctAnswer = (question.answers as Array<{ id: string; is_correct?: boolean }>).find((a) => a.is_correct)
      
      if (!userAnswer) {
        // User didn't answer this question
        userAnswersData.push({
          question_id: question.id,
          selected_answer_id: null,
          is_correct: false,
          time_spent: 0
        })
        continue
      }

      const isCorrect = correctAnswer && userAnswer.selectedAnswerId === correctAnswer.id
      if (isCorrect) {
        correctAnswers++
        totalPoints += question.points_value
      }

      userAnswersData.push({
        question_id: question.id,
        selected_answer_id: userAnswer.selectedAnswerId,
        is_correct: isCorrect,
        time_spent: userAnswer.timeSpent || 0
      })
    }

    // Calculate bonuses
    const totalQuestions = questions.length
    const accuracy = correctAnswers / totalQuestions
    const speedBonus = Math.max(0, (challenge.time_limit * 60 - completionTime) / 10) // Bonus for fast completion
    const accuracyBonus = accuracy > 0.8 ? totalPoints * 0.2 : 0 // 20% bonus for >80% accuracy
    
    const finalScore = Math.round(totalPoints + speedBonus + accuracyBonus)

    // Create challenge attempt
    const { data: attempt, error: attemptError } = await supabase
      .from('challenge_attempts')
      .insert([{
        user_id: req.user!.id,
        challenge_id: challengeId,
        score: finalScore,
        correct_answers: correctAnswers,
        total_questions: totalQuestions,
        completion_time: completionTime
      }])
      .select()
      .single()

    if (attemptError) {
      console.error('Error creating attempt:', attemptError)
      return res.status(500).json({ error: 'Failed to save attempt' })
    }

    // Save user answers
    const userAnswersWithAttempt = userAnswersData.map((answer) => ({
      ...answer,
      attempt_id: attempt.id
    }))

    const { error: answersError } = await supabase
      .from('user_answers')
      .insert(userAnswersWithAttempt)

    if (answersError) {
      console.error('Error saving user answers:', answersError)
      // Continue even if answers couldn't be saved
    }

    // Update user points and streak
    await updateUserStats(req.user!.id, finalScore)

    // Update leaderboard cache
    await updateLeaderboardCache(req.user!.id, finalScore)

    res.json({
      score: finalScore,
      correctAnswers,
      totalQuestions,
      accuracyBonus: Math.round(accuracyBonus),
      speedBonus: Math.round(speedBonus),
      attemptId: attempt.id
    })
  } catch (error) {
    console.error('Submit attempt error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Helper function to update user stats
async function updateUserStats(userId: string, score: number) {
  try {
    if (!supabase) {
      return
    }
    // Get current user stats
    const { data: user } = await supabase
      .from('users')
      .select('total_points, current_streak, longest_streak, created_at')
      .eq('id', userId)
      .single()

    if (!user) return

    const today = new Date().toISOString().split('T')[0]
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    // Check if user played yesterday
    const { data: yesterdayAttempt } = await supabase
      .from('challenge_attempts')
      .select('id')
      .eq('user_id', userId)
      .gte('created_at', `${yesterday}T00:00:00Z`)
      .lt('created_at', `${today}T00:00:00Z`)
      .limit(1)

    let newStreak = user.current_streak
    if (yesterdayAttempt && yesterdayAttempt.length > 0) {
      newStreak += 1
    } else {
      newStreak = 1 // Reset streak if didn't play yesterday
    }

    const newLongestStreak = Math.max(user.longest_streak, newStreak)
    const newTotalPoints = user.total_points + score

    await supabase
      .from('users')
      .update({
        total_points: newTotalPoints,
        current_streak: newStreak,
        longest_streak: newLongestStreak
      })
      .eq('id', userId)
  } catch (error) {
    console.error('Error updating user stats:', error)
  }
}

// Helper function to update leaderboard cache
async function updateLeaderboardCache(userId: string, score: number) {
  try {
    const today = new Date().toISOString().split('T')[0]
    const weeklyKey = `leaderboard:daily:${today}`
    
    // Add to daily leaderboard (Redis sorted set)
    const redisClient = getRedisClient()
    if (!redisClient) {
      return
    }
    await redisClient.zAdd(weeklyKey, {
      score: score,
      value: userId
    })
    
    // Set expiry for daily leaderboard (keep for 7 days)
    await redisClient.expire(weeklyKey, 7 * 24 * 60 * 60)
  } catch (error) {
    console.error('Error updating leaderboard cache:', error)
  }
}

export default router
