import { Router } from 'express';
import { searchSchema } from '@devsync/shared';
import { prisma, assertDb } from '../lib/prisma.js';
import { asyncHandler, ok } from '../lib/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

export const searchRouter = Router();
searchRouter.use(requireAuth);

searchRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const input = searchSchema.parse(req.query);
    const userId = req.user!.id;

    await prisma.recentSearch.create({
      data: { userId, query: input.q, type: input.type },
    });

    const results: {
      projects: unknown[];
      files: unknown[];
      users: unknown[];
      messages: unknown[];
    } = { projects: [], files: [], users: [], messages: [] };

    if (input.type === 'all' || input.type === 'projects') {
      results.projects = await prisma.project.findMany({
        where: {
          OR: [{ ownerId: userId }, { members: { some: { userId } } }],
          AND: [
            {
              OR: [
                { name: { contains: input.q, mode: 'insensitive' } },
                { description: { contains: input.q, mode: 'insensitive' } },
              ],
            },
          ],
        },
        take: input.pageSize,
      });
    }

    if (input.type === 'all' || input.type === 'files') {
      results.files = await prisma.file.findMany({
        where: {
          project: { OR: [{ ownerId: userId }, { members: { some: { userId } } }] },
          OR: [
            { name: { contains: input.q, mode: 'insensitive' } },
            { path: { contains: input.q, mode: 'insensitive' } },
            { content: { contains: input.q, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          name: true,
          path: true,
          language: true,
          projectId: true,
          updatedAt: true,
        },
        take: input.pageSize,
      });
    }

    if (input.type === 'all' || input.type === 'users') {
      results.users = await prisma.user.findMany({
        where: {
          OR: [
            { username: { contains: input.q, mode: 'insensitive' } },
            { displayName: { contains: input.q, mode: 'insensitive' } },
          ],
          deletedAt: null,
        },
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
        },
        take: input.pageSize,
      });
    }

    if (input.type === 'all' || input.type === 'messages') {
      results.messages = await prisma.message.findMany({
        where: {
          project: { OR: [{ ownerId: userId }, { members: { some: { userId } } }] },
          content: { contains: input.q, mode: 'insensitive' },
          deletedAt: null,
        },
        include: {
          author: { select: { id: true, username: true, displayName: true } },
          project: { select: { id: true, name: true } },
        },
        take: input.pageSize,
      });
    }

    return ok(res, results);
  }),
);

searchRouter.get(
  '/recent',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const recent = await prisma.recentSearch.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    return ok(res, recent);
  }),
);
