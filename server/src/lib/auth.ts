import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export type Role = 'CASEWORKER' | 'ADMIN';
export interface AuthUser {
  id: string;
  role: Role;
  area: string | null;
}

export function signToken(user: AuthUser): string {
  return jwt.sign(user, config.jwtSecret, { expiresIn: '12h' });
}

export function verifyToken(token: string): AuthUser {
  const payload = jwt.verify(token, config.jwtSecret) as AuthUser & jwt.JwtPayload;
  return { id: payload.id, role: payload.role, area: payload.area ?? null };
}
