import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { apiBase } from '../lib/config'
import { Trophy, Clock, Star, Play, TrendingUp, Calendar, User } from 'lucide-react'

interface DailyChallenge {
  id: string
  title: string
  description: string
  category: string
  difficulty: 'easy' | 'medium' | 'hard'
  time_limit: number
  questions: Question[]
}

interface Question {
  id: string
  question_text: string
  question_type: string
  order_index: number
  points_value: number
  answers: Answer[]
}

interface Answer {
  id: string
  answer_text: string
  order_index: number
}

interface UserAttempt {
  id: string
  score: number
  completedAt: string
}

export default function Dashboard() {
  const { user, token } = useAuthStore()
  const [dailyChallenge, setDailyChallenge] = useState<DailyChallenge | null>(null)
  const [userAttempt, setUserAttempt] = useState<UserAttempt | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isGuest, setIsGuest] = useState(false)

  useEffect(() => {
    fetchDailyChallenge()
  }, [])

  const fetchDailyChallenge = async () => {
    try {
      let data: any = null
      if (token) {
        const response = await fetch(`${apiBase()}/challenges/daily`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })
        if (response.status === 401 || response.status === 404) {
          const guestRes = await fetch(`${apiBase()}/challenges/daily/guest`)
          if (!guestRes.ok) {
            throw new Error('Failed to fetch daily challenge')
          }
          data = await guestRes.json()
          setIsGuest(true)
        } else if (response.ok) {
          data = await response.json()
        } else {
          throw new Error('Failed to fetch daily challenge')
        }
      } else {
        const guestRes = await fetch(`${apiBase()}/challenges/daily/guest`)
        if (!guestRes.ok) {
          throw new Error('Failed to fetch daily challenge')
        }
        data = await guestRes.json()
        setIsGuest(true)
      }
      setDailyChallenge(data.challenge)
      setUserAttempt(data.userAttempt || null)
    } catch (error) {
      console.error('Error fetching daily challenge:', error)
      setError('Failed to load daily challenge')
    } finally {
      setIsLoading(false)
    }
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'text-green-600 bg-green-100'
      case 'medium': return 'text-yellow-600 bg-yellow-100'
      case 'hard': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getDifficultyLabel = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'Easy'
      case 'medium': return 'Medium'
      case 'hard': return 'Hard'
      default: return 'Unknown'
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading daily challenge...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
            <h3 className="text-lg font-semibold text-red-800 mb-2">Error</h3>
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={fetchDailyChallenge}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-600">Welcome back, {user?.username}!</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-gray-500">Total Points</p>
                <p className="text-xl font-bold text-blue-600">{user?.total_points || 0}</p>
              </div>
              <Link
                to="/profile"
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Profile
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Daily Challenge */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 flex items-center">
                  <Calendar className="w-5 h-5 mr-2 text-blue-600" />
                  Today's Challenge
                </h2>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getDifficultyColor(dailyChallenge?.difficulty || '')}`}>
                  {getDifficultyLabel(dailyChallenge?.difficulty || '')}
                </span>
              </div>

              {dailyChallenge && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {dailyChallenge.title}
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {dailyChallenge.description}
                    </p>
                    <div className="flex items-center space-x-6 text-sm text-gray-500">
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1" />
                        {dailyChallenge.time_limit} minutes
                      </div>
                      <div className="flex items-center">
                        <Trophy className="w-4 h-4 mr-1" />
                        {dailyChallenge.questions.length} questions
                      </div>
                      <div className="flex items-center">
                        <Star className="w-4 h-4 mr-1" />
                        {dailyChallenge.category}
                      </div>
                    </div>
                  </div>

                  {userAttempt ? (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-green-800 font-medium">Challenge Completed!</p>
                          <p className="text-green-600 text-sm">
                            You scored {userAttempt.score} points on {new Date(userAttempt.completedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-green-800">{userAttempt.score}</p>
                          <p className="text-green-600 text-sm">points</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <Link
                      to={`/challenge/${dailyChallenge.id}`}
                      className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200"
                    >
                      <Play className="w-5 h-5 mr-2" />
                      Start Challenge
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Trophy className="w-6 h-6 text-blue-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm text-gray-500">Current Streak</p>
                    <p className="text-xl font-bold text-gray-900">{user?.current_streak || 0}</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <TrendingUp className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm text-gray-500">Longest Streak</p>
                    <p className="text-xl font-bold text-gray-900">{user?.longest_streak || 0}</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="flex items-center">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Star className="w-6 h-6 text-purple-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm text-gray-500">Member Since</p>
                    <p className="text-sm font-medium text-gray-900">
                      {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Link
                  to="/leaderboard"
                  className="w-full flex items-center justify-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <Trophy className="w-4 h-4 mr-2" />
                  View Leaderboard
                </Link>
                <Link
                  to="/achievements"
                  className="w-full flex items-center justify-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <Star className="w-4 h-4 mr-2" />
                  Achievements
                </Link>
                <Link
                  to="/profile"
                  className="w-full flex items-center justify-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <User className="w-4 h-4 mr-2" />
                  Edit Profile
                </Link>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
              <div className="space-y-3">
                <div className="flex items-center text-sm text-gray-600">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                  <span>Completed daily challenge</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                  <span>Earned achievement: Speed Demon</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <div className="w-2 h-2 bg-purple-500 rounded-full mr-3"></div>
                  <span>Moved up 5 places on leaderboard</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
