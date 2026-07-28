import { Router } from 'express';
import { createMessageSchema, paginationSchema } from '@devsync/shared';
import { prisma, assertDb } from '../lib/prisma.js';
import { asyncHandler, ok } from '../lib/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { assertRole, getProjectAccess } from '../services/access.js';

export const messagesRouter = Router({ mergeParams: true });
messagesRouter.use(requireAuth);

messagesRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const query = paginationSchema.parse(req.query);
    await getProjectAccess(req.params.projectId, req.user!.id);
    const where = { projectId: req.params.projectId, deletedAt: null };
    const [total, items] = await Promise.all([
      prisma.message.count({ where }),
      prisma.message.findMany({
        where,
        include: {
          author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          reads: { select: { userId: true, readAt: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return ok(res, items.reverse(), {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    });
  }),
);

messagesRouter.post(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const input = createMessageSchema.parse(req.body);
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'VIEWER');
    const message = await prisma.message.create({
      data: {
        ...input,
        projectId: req.params.projectId,
        authorId: req.user!.id,
      },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        reads: true,
      },
    });
    return ok(res, message, undefined, 201);
  }),
);

messagesRouter.post(
  '/:messageId/read',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    await getProjectAccess(req.params.projectId, req.user!.id);
    await prisma.messageRead.upsert({
      where: {
        messageId_userId: { messageId: req.params.messageId, userId: req.user!.id },
      },
      create: { messageId: req.params.messageId, userId: req.user!.id },
      update: { readAt: new Date() },
    });
    return ok(res, { read: true });
  }),
);
