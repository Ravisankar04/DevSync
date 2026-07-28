import { Router } from 'express';
import { inviteSchema } from '@devsync/shared';
import { prisma, assertDb } from '../lib/prisma.js';
import { asyncHandler, ok, AppError } from '../lib/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { assertRole, getProjectAccess } from '../services/access.js';

export const invitesRouter = Router({ mergeParams: true });

invitesRouter.use(requireAuth);

invitesRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'OWNER');
    const invites = await prisma.invite.findMany({
      where: { projectId: req.params.projectId },
      orderBy: { createdAt: 'desc' },
    });
    return ok(res, invites);
  }),
);

invitesRouter.post(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const input = inviteSchema.parse(req.body);
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'OWNER');
    const receiver = await prisma.user.findUnique({ where: { email: input.email } });
    const invite = await prisma.invite.create({
      data: {
        email: input.email,
        role: input.role,
        projectId: req.params.projectId,
        senderId: req.user!.id,
        receiverId: receiver?.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    if (receiver) {
      await prisma.notification.create({
        data: {
          userId: receiver.id,
          projectId: req.params.projectId,
          type: 'ROOM_INVITE',
          title: 'Project invite',
          body: `${req.user!.username} invited you to collaborate`,
          metadata: { inviteId: invite.id, token: invite.token },
        },
      });
    }
    return ok(res, invite, undefined, 201);
  }),
);

export const inviteActionsRouter = Router();
inviteActionsRouter.use(requireAuth);

inviteActionsRouter.post(
  '/:token/accept',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const invite = await prisma.invite.findUnique({ where: { token: req.params.token } });
    if (!invite || invite.status !== 'PENDING') {
      throw new AppError('Invite not found', 404, 'NOT_FOUND');
    }
    if (invite.expiresAt < new Date()) {
      await prisma.invite.update({ where: { id: invite.id }, data: { status: 'EXPIRED' } });
      throw new AppError('Invite expired', 410, 'EXPIRED');
    }
    if (invite.email !== req.user!.email) {
      throw new AppError('Invite email mismatch', 403, 'FORBIDDEN');
    }

    await prisma.$transaction([
      prisma.invite.update({
        where: { id: invite.id },
        data: { status: 'ACCEPTED', receiverId: req.user!.id },
      }),
      prisma.projectMember.upsert({
        where: {
          projectId_userId: { projectId: invite.projectId, userId: req.user!.id },
        },
        create: {
          projectId: invite.projectId,
          userId: req.user!.id,
          role: invite.role,
        },
        update: { role: invite.role },
      }),
      prisma.notification.create({
        data: {
          userId: invite.senderId,
          projectId: invite.projectId,
          type: 'INVITE_ACCEPTED',
          title: 'Invite accepted',
          body: `${req.user!.username} accepted your invite`,
        },
      }),
    ]);

    return ok(res, { projectId: invite.projectId });
  }),
);
