import { useState, useEffect } from 'react'
import { Trophy, Medal, Star, TrendingUp, Users, Clock } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { apiBase } from '../lib/config'

interface Ranking {
  rank: number
  userId: string
  username: string
  totalPoints: number
  score: number
  period: string
}

interface UserRank {
  rank: number | null
  username: string
  totalPoints: number
  score: number
}

export default function Leaderboard() {
  const { user } = useAuthStore()
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly' | 'all-time'>('daily')
  const [rankings, setRankings] = useState<Ranking[]>([])
  const [userRank, setUserRank] = useState<UserRank | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchLeaderboard()
  }, [activeTab])

  const fetchLeaderboard = async () => {
    try {
      setIsLoading(true)
      
      // Fetch rankings
      const rankingsResponse = await fetch(
        `${apiBase()}/leaderboard/${activeTab}?limit=50`
      )
      
      if (!rankingsResponse.ok) {
        throw new Error('Failed to fetch leaderboard')
      }
      
      const rankingsData = await rankingsResponse.json()
      setRankings(rankingsData.rankings)
      
      // Fetch user rank if logged in
      if (user) {
        const userRankResponse = await fetch(
          `${apiBase()}/leaderboard/user/${user.id}/rank?period=${activeTab}`
        )
        
        if (userRankResponse.ok) {
          const userRankData = await userRankResponse.json()
          setUserRank(userRankData.userRank)
        }
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error)
      setError('Failed to load leaderboard')
    } finally {
      setIsLoading(false)
    }
  }

  const getRankIcon = (rank: number) => {
    if (rank === 1) {
      return <Trophy className="w-6 h-6 text-yellow-500" />
    } else if (rank === 2) {
      return <Medal className="w-6 h-6 text-gray-400" />
    } else if (rank === 3) {
      return <Medal className="w-6 h-6 text-orange-600" />
    } else {
      return <span className="text-lg font-bold text-gray-600">#{rank}</span>
    }
  }

  const getRankColor = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-white'
    if (rank === 2) return 'bg-gradient-to-r from-gray-300 to-gray-500 text-white'
    if (rank === 3) return 'bg-gradient-to-r from-orange-400 to-orange-600 text-white'
    return 'bg-white text-gray-900'
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading leaderboard...</p>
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
              onClick={fetchLeaderboard}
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
              <h1 className="text-2xl font-bold text-gray-900">Leaderboard</h1>
              <p className="text-gray-600">Compete with players worldwide</p>
            </div>
            <div className="flex items-center space-x-4">
              {user && (
                <div className="text-right">
                  <p className="text-sm text-gray-500">Your Rank</p>
                  <p className="text-lg font-bold text-blue-600">
                    {userRank?.rank ? `#${userRank.rank}` : 'Not ranked'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex justify-center mb-8">
          <div className="bg-white rounded-lg p-1 shadow-sm">
            {(['daily', 'weekly', 'all-time'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1).replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Leaderboard */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4">
                <div className="flex items-center">
                  <Trophy className="w-6 h-6 text-white mr-3" />
                  <h2 className="text-xl font-bold text-white">
                    Top Players - {activeTab.charAt(0).toUpperCase() + activeTab.slice(1).replace('-', ' ')}
                  </h2>
                </div>
              </div>
              
              <div className="divide-y divide-gray-200">
                {rankings.map((ranking, index) => (
                  <div
                    key={ranking.userId}
                    className={`px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors ${
                      user?.id === ranking.userId ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                    }`}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center justify-center w-12 h-12">
                        {getRankIcon(ranking.rank)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">
                          {ranking.username}
                          {user?.id === ranking.userId && (
                            <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-sm text-gray-500">
                          {ranking.totalPoints} total points
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">
                        {ranking.score}
                      </p>
                      <p className="text-sm text-gray-500">points</p>
                    </div>
                  </div>
                ))}
                
                {rankings.length === 0 && (
                  <div className="px-6 py-12 text-center">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No rankings available for this period</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Your Stats */}
            {user && userRank && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-blue-600" />
                  Your Stats
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Current Rank</span>
                    <span className="font-bold text-blue-600">
                      {userRank.rank ? `#${userRank.rank}` : 'Not ranked'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Score</span>
                    <span className="font-bold text-gray-900">{userRank.score}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Total Points</span>
                    <span className="font-bold text-gray-900">{userRank.totalPoints}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Top Performers */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Performers</h3>
              <div className="space-y-3">
                {rankings.slice(0, 3).map((ranking) => (
                  <div key={ranking.userId} className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      {getRankIcon(ranking.rank)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {ranking.username}
                      </p>
                      <p className="text-xs text-gray-500">
                        {ranking.score} points
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* How to Climb */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">How to Climb</h3>
              <div className="space-y-3 text-sm text-gray-600">
                <div className="flex items-start">
                  <Star className="w-4 h-4 text-yellow-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span>Answer questions correctly to earn points</span>
                </div>
                <div className="flex items-start">
                  <Clock className="w-4 h-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span>Complete challenges quickly for speed bonuses</span>
                </div>
                <div className="flex items-start">
                  <Trophy className="w-4 h-4 text-purple-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span>Play daily challenges for bonus points</span>
                </div>
                <div className="flex items-start">
                  <TrendingUp className="w-4 h-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span>Maintain streaks for additional rewards</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
