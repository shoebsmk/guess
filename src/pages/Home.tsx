import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Trophy, Clock, Users, Star, Play, ArrowRight } from 'lucide-react'

export default function Home() {
  const [showFeatures, setShowFeatures] = useState(false)

  const features = [
    {
      icon: <Trophy className="w-8 h-8 text-yellow-500" />,
      title: "Daily Challenges",
      description: "New trivia challenges every day to test your knowledge across various categories."
    },
    {
      icon: <Clock className="w-8 h-8 text-blue-500" />,
      title: "Timed Gameplay",
      description: "Race against the clock with our exciting timed challenges and bonus scoring."
    },
    {
      icon: <Users className="w-8 h-8 text-green-500" />,
      title: "Leaderboards",
      description: "Compete with players worldwide and climb the daily, weekly, and all-time rankings."
    },
    {
      icon: <Star className="w-8 h-8 text-purple-500" />,
      title: "Achievements",
      description: "Earn achievements and unlock rewards as you progress through challenges."
    }
  ]

  const categories = [
    { name: "General Knowledge", color: "bg-blue-500" },
    { name: "Science", color: "bg-green-500" },
    { name: "History", color: "bg-yellow-500" },
    { name: "Geography", color: "bg-red-500" },
    { name: "Sports", color: "bg-purple-500" },
    { name: "Entertainment", color: "bg-pink-500" }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Welcome to{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
                Guess Game
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Test your knowledge with daily trivia challenges! Compete with players worldwide, 
              earn achievements, and climb the leaderboards in this exciting quiz game.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/auth/signup"
                className="inline-flex items-center px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                <Play className="w-5 h-5 mr-2" />
                Start Playing
              </Link>
              <button
                onClick={() => setShowFeatures(!showFeatures)}
                className="inline-flex items-center px-8 py-3 bg-white text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl border border-gray-200"
              >
                Learn More
                <ArrowRight className="w-5 h-5 ml-2" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Game Features
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Experience the ultimate trivia challenge with our comprehensive set of features
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center p-6 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors duration-200">
                <div className="flex justify-center mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Challenge Categories
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Explore a wide range of topics and test your knowledge across different categories
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((category, index) => (
              <div
                key={index}
                className={`${category.color} text-white p-6 rounded-xl text-center hover:scale-105 transition-transform duration-200 cursor-pointer`}
              >
                <h3 className="font-semibold text-lg">{category.name}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-purple-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Test Your Knowledge?
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Join thousands of players who are already enjoying our daily trivia challenges. 
            Sign up now and start your trivia journey!
          </p>
          <Link
            to="/auth/signup"
            className="inline-flex items-center px-8 py-3 bg-white text-blue-600 font-semibold rounded-lg hover:bg-gray-100 transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            Get Started Now
            <ArrowRight className="w-5 h-5 ml-2" />
          </Link>
        </div>
      </section>
    </div>
  )
}