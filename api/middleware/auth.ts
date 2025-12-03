import jwt from 'jsonwebtoken'
import { Request, Response, NextFunction } from 'express'

export interface RequestWithUser extends Request {
  user?: UserClaims
}

export type UserClaims = {
  id: string
  email: string
  username: string
  role: string
}

export const authenticateToken = (req: RequestWithUser, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return res.status(401).json({ error: 'Access token required' })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as UserClaims
    req.user = decoded
    next()
  } catch {
    return res.status(403).json({ error: 'Invalid or expired token' })
  }
}

export const generateTokens = (user: UserClaims) => {
  const payload = {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role
  }

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET!, {
    expiresIn: '15m'
  })

  const refreshToken = jwt.sign(payload, process.env.JWT_SECRET!, {
    expiresIn: '7d'
  })

  return { accessToken, refreshToken }
}
