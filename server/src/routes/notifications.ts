import { Router } from 'express';
import { paginationSchema } from '@devsync/shared';
import { prisma, assertDb } from '../lib/prisma.js';
import { asyncHandler, ok } from '../lib/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

notificationsRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const query = paginationSchema.parse(req.query);
    const where = { userId: req.user!.id };
    const [total, items, unread] = await Promise.all([
      prisma.notification.count({ where }),
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        include: {
          project: { select: { id: true, name: true, slug: true } },
        },
      }),
      prisma.notification.count({ where: { ...where, read: false } }),
    ]);
    return ok(res, { items, unread }, {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    });
  }),
);

notificationsRouter.post(
  '/read-all',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, read: false },
      data: { read: true },
    });
    return ok(res, { read: true });
  }),
);

notificationsRouter.patch(
  '/:id/read',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user!.id },
      data: { read: true },
    });
    return ok(res, { read: true });
  }),
);
