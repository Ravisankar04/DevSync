import { Router } from 'express';
import { createCommentReplySchema, createCommentSchema } from '@devsync/shared';
import { prisma, assertDb } from '../lib/prisma.js';
import { asyncHandler, ok, AppError } from '../lib/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { assertRole, getProjectAccess } from '../services/access.js';

export const commentsRouter = Router({ mergeParams: true });
commentsRouter.use(requireAuth);

commentsRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    await getProjectAccess(req.params.projectId, req.user!.id);
    const fileId = req.query.fileId ? String(req.query.fileId) : undefined;
    const comments = await prisma.comment.findMany({
      where: {
        projectId: req.params.projectId,
        ...(fileId ? { fileId } : {}),
      },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        replies: {
          include: {
            author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return ok(res, comments);
  }),
);

commentsRouter.post(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const input = createCommentSchema.parse(req.body);
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'EDITOR');
    if (input.lineEnd < input.lineStart) {
      throw new AppError('lineEnd must be >= lineStart', 400, 'VALIDATION');
    }
    const comment = await prisma.comment.create({
      data: {
        ...input,
        projectId: req.params.projectId,
        authorId: req.user!.id,
      },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        replies: true,
      },
    });

    const members = await prisma.projectMember.findMany({
      where: { projectId: req.params.projectId, userId: { not: req.user!.id } },
    });
    if (members.length) {
      await prisma.notification.createMany({
        data: members.map((m) => ({
          userId: m.userId,
          projectId: req.params.projectId,
          type: 'COMMENT_ADDED',
          title: 'New comment',
          body: `${req.user!.username} commented on a file`,
          metadata: { commentId: comment.id, fileId: comment.fileId },
        })),
      });
    }

    return ok(res, comment, undefined, 201);
  }),
);

commentsRouter.post(
  '/:commentId/resolve',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'EDITOR');
    const comment = await prisma.comment.update({
      where: { id: req.params.commentId },
      data: { resolved: true },
    });
    return ok(res, comment);
  }),
);

commentsRouter.post(
  '/:commentId/replies',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const input = createCommentReplySchema.parse(req.body);
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'EDITOR');
    const reply = await prisma.commentReply.create({
      data: {
        content: input.content,
        commentId: req.params.commentId,
        authorId: req.user!.id,
      },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });
    return ok(res, reply, undefined, 201);
  }),
);
