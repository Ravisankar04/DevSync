import { Router } from 'express';
import { updateProfileSchema } from '@devsync/shared';
import { prisma, assertDb } from '../lib/prisma.js';
import { asyncHandler, ok, AppError } from '../lib/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

export const usersRouter = Router();

usersRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const [ownedCount, collabCount, starredCount] = await Promise.all([
      prisma.project.count({ where: { ownerId: req.user!.id, isArchived: false } }),
      prisma.projectMember.count({
        where: { userId: req.user!.id, role: { not: 'OWNER' } },
      }),
      prisma.starredProject.count({ where: { userId: req.user!.id } }),
    ]);
    return ok(res, {
      ...req.user,
      stats: {
        projects: ownedCount,
        collaborations: collabCount,
        starred: starredCount,
      },
    });
  }),
);

usersRouter.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const input = updateProfileSchema.parse(req.body);
    if (input.username) {
      const taken = await prisma.user.findFirst({
        where: { username: input.username, NOT: { id: req.user!.id } },
      });
      if (taken) throw new AppError('Username already taken', 409, 'CONFLICT');
    }
    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: input,
    });
    return ok(res, user);
  }),
);

usersRouter.delete(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { deletedAt: new Date(), email: `deleted-${req.user!.id}@devsync.local` },
    });
    return ok(res, { deleted: true });
  }),
);

usersRouter.get(
  '/me/export',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const userId = req.user!.id;
    const [user, projects, messages, comments] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.project.findMany({ where: { ownerId: userId } }),
      prisma.message.findMany({ where: { authorId: userId } }),
      prisma.comment.findMany({ where: { authorId: userId } }),
    ]);
    return ok(res, { user, projects, messages, comments, exportedAt: new Date().toISOString() });
  }),
);

usersRouter.get(
  '/:username',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const user = await prisma.user.findUnique({
      where: { username: req.params.username },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        createdAt: true,
      },
    });
    if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
    return ok(res, user);
  }),
);
