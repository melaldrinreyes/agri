import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret'
const JWT_EXPIRES = process.env.JWT_EXPIRES || '7d'

export type TokenPayload = {
  email: string
  role: string
}

export function signToken(payload: TokenPayload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES })
}

export function verifyToken(token?: string | null) {
  if (!token) return null
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload
    return decoded
  } catch (err) {
    return null
  }
}

export default { signToken, verifyToken }
