/**
 * Vercel serverless catch-all to route to Express app
 */
import type { VercelRequest, VercelResponse } from '@vercel/node'
import app from './app'

export const config = { runtime: 'nodejs' }

export default function handler(req: VercelRequest, res: VercelResponse) {
  return (app as any)(req, res)
}
