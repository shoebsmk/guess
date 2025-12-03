import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { apiBase } from '../lib/config'
import { Clock, CheckCircle, ArrowRight } from 'lucide-react'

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

interface UserAnswer {
  questionId: string
  selectedAnswerId: string | null
  timeSpent: number
}

export default function Challenge() {
  const { challengeId } = useParams<{ challengeId: string }>()
  const { token } = useAuthStore()
  const navigate = useNavigate()
  
  const [challenge, setChallenge] = useState<{
    id: string
    title: string
    description: string
    category: string
    difficulty: string
    time_limit: number
    questions: Question[]
  } | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([])
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [startTime, setStartTime] = useState<number>(0)
  const [isGuest, setIsGuest] = useState(false)

  useEffect(() => {
    fetchChallenge()
  }, [challengeId])

  useEffect(() => {
    if (challenge && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handleTimeUp()
            return 0
          }
          return prev - 1
        })
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [timeRemaining, challenge])

  const fetchChallenge = async () => {
    try {
      const response = await fetch(`${apiBase()}/challenges/daily`, {
        headers: token ? {
          'Authorization': `Bearer ${token}`,
        } : {}
      })

      let data
      if (response.status === 401 || response.status === 404) {
        const guestRes = await fetch(`${apiBase()}/challenges/daily/guest`)
        data = await guestRes.json()
        setIsGuest(true)
      } else if (response.ok) {
        data = await response.json()
      } else {
        throw new Error('Failed to fetch challenge')
      }
      setChallenge(data.challenge)
      setQuestions(data.challenge.questions.sort((a: Question, b: Question) => a.order_index - b.order_index))
      setTimeRemaining(data.challenge.time_limit * 60) // Convert minutes to seconds
      setStartTime(Date.now())
      
      // Initialize user answers
      const initialAnswers = data.challenge.questions.map((q: Question) => ({
        questionId: q.id,
        selectedAnswerId: null,
        timeSpent: 0
      }))
      setUserAnswers(initialAnswers)
    } catch (error) {
      console.error('Error fetching challenge:', error)
      setError('Failed to load challenge')
    } finally {
      setIsLoading(false)
    }
  }

  const handleTimeUp = () => {
    if (!isSubmitting) {
      submitChallenge()
    }
  }

  const handleAnswerSelect = (answerId: string) => {
    const currentTime = Date.now()
    const timeSpent = Math.floor((currentTime - startTime) / 1000)
    
    setUserAnswers(prev => prev.map((answer, index) => 
      index === currentQuestionIndex 
        ? { ...answer, selectedAnswerId: answerId, timeSpent }
        : answer
    ))
  }

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1)
      setStartTime(Date.now())
    }
  }

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1)
      setStartTime(Date.now())
    }
  }

  const submitChallenge = async () => {
    if (isSubmitting) return
    
    setIsSubmitting(true)
    
    try {
      const totalTime = challenge.time_limit * 60 - timeRemaining
      if (isGuest) {
        const correctAnswers = userAnswers.filter(a => a.selectedAnswerId !== null).length // approximate
        const totalPoints = userAnswers.filter(a => a.selectedAnswerId !== null).length * 10
        const accuracy = totalPoints > 0 ? correctAnswers / userAnswers.length : 0
        const speedBonus = Math.max(0, (challenge.time_limit * 60 - totalTime) / 10)
        const accuracyBonus = accuracy > 0.8 ? totalPoints * 0.2 : 0
        const finalScore = Math.round(totalPoints + speedBonus + accuracyBonus)
        navigate('/dashboard', {
          state: {
            challengeCompleted: true,
            score: finalScore,
            correctAnswers,
            totalQuestions: userAnswers.length
          }
        })
        return
      }

      const response = await fetch(
        `${apiBase()}/challenges/${challengeId}/attempt`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            answers: userAnswers,
            completionTime: totalTime
          }),
        }
      )

      if (!response.ok) {
        throw new Error('Failed to submit challenge')
      }

      const result = await response.json()
      navigate('/dashboard', {
        state: {
          challengeCompleted: true,
          score: result.score,
          correctAnswers: result.correctAnswers,
          totalQuestions: result.totalQuestions
        }
      })
    } catch (error) {
      console.error('Error submitting challenge:', error)
      setError('Failed to submit challenge. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const currentQuestion = questions[currentQuestionIndex]
  const currentAnswer = userAnswers[currentQuestionIndex]

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading challenge...</p>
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
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Back to Dashboard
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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{challenge?.title}</h1>
              <p className="text-sm text-gray-600">
                Question {currentQuestionIndex + 1} of {questions.length}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className={`flex items-center px-3 py-2 rounded-lg ${
                timeRemaining <= 60 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
              }`}>
                <Clock className="w-5 h-5 mr-2" />
                <span className="font-mono font-bold">{formatTime(timeRemaining)}</span>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Score</p>
                <p className="text-lg font-bold text-gray-900">
                  {userAnswers.filter(a => a.selectedAnswerId).length * 10}
                </p>
              </div>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentQuestion && (
          <div className="bg-white rounded-xl shadow-lg p-8">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                {currentQuestion.question_text}
              </h2>
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <span>Points: {currentQuestion.points_value}</span>
                <span>Category: {challenge?.category}</span>
                <span>Difficulty: {challenge?.difficulty}</span>
              </div>
            </div>

            <div className="space-y-3 mb-8">
              {currentQuestion.answers
                .sort((a, b) => a.order_index - b.order_index)
                .map((answer) => (
                <button
                  key={answer.id}
                  onClick={() => handleAnswerSelect(answer.id)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all duration-200 ${
                    currentAnswer?.selectedAnswerId === answer.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center">
                    {currentAnswer?.selectedAnswerId === answer.id ? (
                      <CheckCircle className="w-5 h-5 text-blue-600 mr-3" />
                    ) : (
                      <div className="w-5 h-5 border-2 border-gray-300 rounded-full mr-3"></div>
                    )}
                    <span className="text-gray-900">{answer.answer_text}</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex justify-between items-center">
              <button
                onClick={handlePreviousQuestion}
                disabled={currentQuestionIndex === 0}
                className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>

              <div className="flex space-x-3">
                {currentQuestionIndex < questions.length - 1 ? (
                  <button
                    onClick={handleNextQuestion}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                  >
                    Next
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </button>
                ) : (
                  <button
                    onClick={submitChallenge}
                    disabled={isSubmitting}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Challenge'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Question Navigator */}
        <div className="mt-6 bg-white rounded-xl shadow-lg p-4">
          <div className="flex flex-wrap gap-2">
            {questions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestionIndex(index)}
                className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${
                  index === currentQuestionIndex
                    ? 'bg-blue-600 text-white'
                    : userAnswers[index]?.selectedAnswerId
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
