/**
 * local server entry file, for local development
 */
import app from './app.js'
import { connectRedis } from './lib/redis.js'

/**
 * Connect to Redis and start server
 */
const PORT = process.env.PORT || 3001

const startServer = async () => {
  try {
    const server = app.listen(PORT, () => {
      console.log(`Server ready on port ${PORT}`)
    })

    // Connect to Redis (non-blocking)
    void connectRedis()

    /**
     * close server
     */
    process.on('SIGTERM', () => {
      console.log('SIGTERM signal received')
      server.close(() => {
        console.log('Server closed')
        process.exit(0)
      })
    })

    process.on('SIGINT', () => {
      console.log('SIGINT signal received')
      server.close(() => {
        console.log('Server closed')
        process.exit(0)
      })
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

startServer()

export default app
