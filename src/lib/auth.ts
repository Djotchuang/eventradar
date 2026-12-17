import type { NextFunction, Request, Response } from 'express';
import { jwtVerify, SignJWT } from 'jose';
import { config } from '../config.js';
import { get } from '../db.js';
import { ApiError } from './errors.js';

const secret = new TextEncoder().encode(config.jwtSecret);

export type AuthUser = { id: string; name: string; email: string; language: string };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function createToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret);
}

export async function userFromToken(token: string | undefined): Promise<AuthUser | undefined> {
  if (!token) return undefined;
  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub) return undefined;
    return get<AuthUser>('SELECT id, name, email, language FROM users WHERE id = ?', payload.sub);
  } catch {
    return undefined;
  }
}

function bearer(req: Request) {
  const h = req.headers.authorization;
  return h?.startsWith('Bearer ') ? h.slice(7) : undefined;
}

/** Route needs a signed-in user. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const user = await userFromToken(bearer(req));
  if (!user) return next(new ApiError(401, 'UNAUTHORIZED', 'Sign in first (missing or invalid token)'));
  req.user = user;
  next();
}

/** Route works signed in or not; req.user is set when a valid token is sent. */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  req.user = await userFromToken(bearer(req));
  next();
}
