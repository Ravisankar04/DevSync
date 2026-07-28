import type { NextFunction, Request, Response } from 'express';
import type { User } from '@prisma/client';
import { verifyAccessToken } from '../lib/supabase.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/http.js';
import { isSupabaseConfigured } from '../config/env.js';

export type AuthedRequest = Request & {
  user?: User;
  accessToken?: string;
};

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  const cookie = req.headers.cookie;
  if (cookie) {
    const match = cookie.match(/(?:^|;\s*)sb-access-token=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
  }
  return null;
}

export async function ensureUserFromSupabase(
  supabaseId: string,
  email: string,
  meta?: { username?: string; avatarUrl?: string; displayName?: string },
): Promise<User> {
  const existing = await prisma.user.findUnique({ where: { supabaseId } });
  if (existing) return existing;

  const baseUsername =
    meta?.username ||
    email
      .split('@')[0]
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 24) ||
    `user${Date.now().toString(36)}`;

  let username = baseUsername;
  let attempt = 0;
  while (await prisma.user.findUnique({ where: { username } })) {
    attempt += 1;
    username = `${baseUsername}${attempt}`;
  }

  return prisma.user.create({
    data: {
      supabaseId,
      email,
      username,
      displayName: meta?.displayName ?? username,
      avatarUrl: meta?.avatarUrl,
    },
  });
}

export async function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    if (!isSupabaseConfigured) {
      throw new AppError('Authentication service is not configured', 503, 'SUPABASE_NOT_CONFIGURED');
    }
    const token = extractToken(req);
    if (!token) throw new AppError('Authentication required', 401, 'UNAUTHORIZED');

    const supabaseUser = await verifyAccessToken(token);
    const email = supabaseUser.email;
    if (!email) throw new AppError('User email missing', 401, 'UNAUTHORIZED');

    const user = await ensureUserFromSupabase(supabaseUser.id, email, {
      username: supabaseUser.user_metadata?.user_name || supabaseUser.user_metadata?.preferred_username,
      avatarUrl: supabaseUser.user_metadata?.avatar_url,
      displayName: supabaseUser.user_metadata?.full_name || supabaseUser.user_metadata?.name,
    });

    req.user = user;
    req.accessToken = token;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    if (!isSupabaseConfigured) return next();
    const token = extractToken(req);
    if (!token) return next();
    const supabaseUser = await verifyAccessToken(token);
    if (supabaseUser.email) {
      req.user = await ensureUserFromSupabase(supabaseUser.id, supabaseUser.email);
      req.accessToken = token;
    }
    next();
  } catch {
    next();
  }
}
