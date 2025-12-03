import { createClient } from 'redis'
import dotenv from 'dotenv'

dotenv.config()

const redisUrl = process.env.REDIS_URL

let client: ReturnType<typeof createClient> | null = null

export const connectRedis = async () => {
  try {
    if (!redisUrl) {
      console.log('Redis URL not set; skipping Redis connection')
      client = null
      return
    }
    client = createClient({ url: redisUrl })
    client.on('error', (err) => console.error('Redis Client Error', err))
    client.on('connect', () => console.log('Redis Client Connected'))
    await client.connect()
    console.log('Connected to Redis successfully')
  } catch (error) {
    console.error('Failed to connect to Redis:', error)
    // Don't throw error for development, just log it
    client = null
  }
}

export const redisClient = client

export default client
