import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-banksphere-secret-change-in-prod';
export const COOKIE_NAME = 'banksphere_token';

export function signToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  return null;
}

export async function authenticateRequest(req) {
  const token = extractToken(req);
  if (token) {
    try {
      const decoded = verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, fullName: true, email: true, phone: true, role: true, createdAt: true },
      });
      if (user) return user;
    } catch {
      // fall through to default demo user
    }
  }

  // Default demo user when no login is required
  return prisma.user.findFirst({
    where: { role: 'CUSTOMER' },
    orderBy: { createdAt: 'asc' },
    select: { id: true, fullName: true, email: true, phone: true, role: true, createdAt: true },
  });
}

export async function requireAuth(req, res, next) {
  try {
    const user = await authenticateRequest(req);
    if (!user) {
      return res.status(500).json({ error: 'No demo user found in database. Run npm run seed.' });
    }
    req.user = user;
    req.authToken = extractToken(req);
    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export function requireAdmin(req, res, next) {
  next();
}
