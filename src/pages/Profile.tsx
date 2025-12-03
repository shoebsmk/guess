import { useState, useEffect } from 'react'
import { User, Trophy, TrendingUp, Clock, Award, Edit, Save, X } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { apiBase } from '../lib/config'

interface UserProfile {
  id: string
  email: string
  username: string
  role: string
  totalPoints: number
  memberSince: string
}

interface UserStats {
  totalAttempts: number
  averageScore: number
  averageAccuracy: number
  totalPoints: number
  currentStreak: number
  longestStreak: number
}

interface StreakData {
  current: number
  longest: number
  isActive: boolean
}

interface Achievement {
  id: string
  name: string
  description: string
  iconUrl: string | null
  pointsReward: number
  earnedAt: string
}

interface RecentAttempt {
  id: string
  score: number
  correctAnswers: number
  totalQuestions: number
  completionTime: number
  accuracy: number
  createdAt: string
  challenge: {
    id: string
    title: string
    category: string
    difficulty: string
  }
}

export default function Profile() {
  const { token } = useAuthStore()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [stats, setStats] = useState<UserStats | null>(null)
  const [streakData, setStreakData] = useState<StreakData | null>(null)
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [recentAttempts, setRecentAttempts] = useState<RecentAttempt[]>([])
  const [isEditing, setIsEditing] = useState(false)
  const [editedUsername, setEditedUsername] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${apiBase()}/users/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch profile')
      }

      const ct = response.headers.get('content-type') || ''
      const data = ct.includes('application/json') ? await response.json() : {}
      setProfile(data.user)
      setStats(data.stats)
      setStreakData(data.streakData)
      setAchievements(data.achievements)
      setRecentAttempts(data.recentAttempts)
      setEditedUsername(data.user.username)
    } catch (error) {
      console.error('Error fetching profile:', error)
      setError('Failed to load profile')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEdit = () => {
    setIsEditing(true)
  }

  const handleCancel = () => {
    setIsEditing(false)
    setEditedUsername(profile?.username || '')
  }

  const handleSave = async () => {
    if (!editedUsername.trim() || editedUsername.length < 3) {
      alert('Username must be at least 3 characters long')
      return
    }

    setIsSaving(true)
    
    try {
      const response = await fetch(`${apiBase()}/users/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username: editedUsername.trim() }),
      })

      if (!response.ok) {
        const raw = await response.text()
        let errorMessage = 'Failed to update profile'
        const parsed = (() => {
          try {
            return raw && raw.trim().startsWith('{') ? JSON.parse(raw) : null
          } catch {
            return null
          }
        })()
        if (parsed && typeof parsed === 'object' && 'error' in (parsed as Record<string, unknown>)) {
          const errVal = (parsed as Record<string, unknown>)['error']
          errorMessage = typeof errVal === 'string' ? errVal : errorMessage
        }
        throw new Error(errorMessage)
      }

      const ct = response.headers.get('content-type') || ''
      const data = ct.includes('application/json') ? await response.json() : {}
      setProfile(data.user)
      setIsEditing(false)
    } catch (error) {
      console.error('Error updating profile:', error)
      alert(error instanceof Error ? error.message : 'Failed to update profile')
    } finally {
      setIsSaving(false)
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading profile...</p>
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
              onClick={fetchProfile}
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
              <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
              <p className="text-gray-600">View your stats and achievements</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-gray-500">Total Points</p>
                <p className="text-xl font-bold text-blue-600">{profile?.totalPoints || 0}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Info */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <User className="w-5 h-5 mr-2 text-blue-600" />
                  Profile Info
                </h2>
                {!isEditing && (
                  <button
                    onClick={handleEdit}
                    className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                )}
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editedUsername}
                      onChange={(e) => setEditedUsername(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  ) : (
                    <p className="text-gray-900 font-medium">{profile?.username}</p>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <p className="text-gray-900">{profile?.email}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <p className="text-gray-900 capitalize">{profile?.role}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Member Since</label>
                  <p className="text-gray-900">
                    {profile?.memberSince ? new Date(profile.memberSince).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>
              
              {isEditing && (
                <div className="flex space-x-3 mt-6">
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex-1 flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {isSaving ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    onClick={handleCancel}
                    disabled={isSaving}
                    className="flex-1 flex items-center justify-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {/* Streak Info */}
            {streakData && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                  Streak Info
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Current Streak</span>
                    <span className={`font-bold ${
                      streakData.isActive ? 'text-green-600' : 'text-gray-600'
                    }`}>
                      {streakData.current} days
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Longest Streak</span>
                    <span className="font-bold text-blue-600">
                      {streakData.longest} days
                    </span>
                  </div>
                  <div className={`mt-4 p-3 rounded-lg ${
                    streakData.isActive ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'
                  }`}>
                    <p className={`text-sm ${
                      streakData.isActive ? 'text-green-800' : 'text-gray-600'
                    }`}>
                      {streakData.isActive 
                        ? 'Keep it up! Your streak is active.'
                        : 'Start a new streak by completing today\'s challenge!'
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Stats */}
            {stats && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Trophy className="w-5 h-5 mr-2 text-yellow-600" />
                  Statistics
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{stats.totalAttempts}</p>
                    <p className="text-sm text-gray-600">Total Attempts</p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{stats.averageScore}</p>
                    <p className="text-sm text-gray-600">Avg Score</p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{stats.averageAccuracy}%</p>
                    <p className="text-sm text-gray-600">Avg Accuracy</p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{stats.totalPoints}</p>
                    <p className="text-sm text-gray-600">Total Points</p>
                  </div>
                </div>
              </div>
            )}

            {/* Achievements */}
            {achievements.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Award className="w-5 h-5 mr-2 text-purple-600" />
                  Achievements ({achievements.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {achievements.slice(0, 4).map((achievement) => (
                    <div key={achievement.id} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                      <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                        <Award className="w-6 h-6 text-purple-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{achievement.name}</h4>
                        <p className="text-sm text-gray-600">{achievement.description}</p>
                        <p className="text-xs text-gray-500">
                          Earned {new Date(achievement.earnedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-purple-600">+{achievement.pointsReward}</p>
                        <p className="text-xs text-gray-500">points</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Activity */}
            {recentAttempts.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Clock className="w-5 h-5 mr-2 text-blue-600" />
                  Recent Activity
                </h3>
                <div className="space-y-4">
                  {recentAttempts.slice(0, 5).map((attempt) => (
                    <div key={attempt.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="text-center">
                          <p className="text-lg font-bold text-gray-900">{attempt.score}</p>
                          <p className="text-xs text-gray-500">points</p>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900">{attempt.challenge.title}</h4>
                          <div className="flex items-center space-x-3 text-sm text-gray-600">
                            <span className={`px-2 py-1 rounded text-xs ${getDifficultyColor(attempt.challenge.difficulty)}`}>
                              {attempt.challenge.difficulty}
                            </span>
                            <span>{attempt.correctAnswers}/{attempt.totalQuestions} correct</span>
                            <span>{attempt.accuracy}% accuracy</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500">
                          {new Date(attempt.createdAt).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-gray-400">
                          {Math.floor(attempt.completionTime / 60)}m {attempt.completionTime % 60}s
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
