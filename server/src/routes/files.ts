import { Router } from 'express';
import {
  createFileSchema,
  createFolderSchema,
  languageFromFilename,
  updateFileSchema,
} from '@devsync/shared';
import { prisma, assertDb } from '../lib/prisma.js';
import { asyncHandler, ok, AppError } from '../lib/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { assertRole, getProjectAccess } from '../services/access.js';

export const filesRouter = Router({ mergeParams: true });
filesRouter.use(requireAuth);

filesRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const projectId = req.params.projectId;
    await getProjectAccess(projectId, req.user!.id);
    const [folders, files] = await Promise.all([
      prisma.folder.findMany({ where: { projectId }, orderBy: { path: 'asc' } }),
      prisma.file.findMany({
        where: { projectId },
        select: {
          id: true,
          name: true,
          path: true,
          language: true,
          size: true,
          folderId: true,
          updatedAt: true,
          createdAt: true,
        },
        orderBy: { path: 'asc' },
      }),
    ]);
    return ok(res, { folders, files });
  }),
);

filesRouter.get(
  '/:fileId',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    await getProjectAccess(req.params.projectId, req.user!.id);
    const file = await prisma.file.findFirst({
      where: { id: req.params.fileId, projectId: req.params.projectId },
    });
    if (!file) throw new AppError('File not found', 404, 'NOT_FOUND');
    return ok(res, file);
  }),
);

filesRouter.post(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const input = createFileSchema.parse(req.body);
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'EDITOR');
    const language = input.language || languageFromFilename(input.name);
    const file = await prisma.file.create({
      data: {
        name: input.name,
        path: input.path,
        folderId: input.folderId ?? null,
        language,
        content: input.content,
        size: Buffer.byteLength(input.content, 'utf8'),
        projectId: req.params.projectId,
      },
    });
    return ok(res, file, undefined, 201);
  }),
);

filesRouter.patch(
  '/:fileId',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const input = updateFileSchema.parse(req.body);
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'EDITOR');
    const existing = await prisma.file.findFirst({
      where: { id: req.params.fileId, projectId: req.params.projectId },
    });
    if (!existing) throw new AppError('File not found', 404, 'NOT_FOUND');

    const content = input.content ?? existing.content;
    const file = await prisma.file.update({
      where: { id: existing.id },
      data: {
        ...input,
        language: input.language ?? (input.name ? languageFromFilename(input.name) : existing.language),
        size: Buffer.byteLength(content, 'utf8'),
      },
    });

    if (input.content !== undefined && input.content !== existing.content) {
      await prisma.fileVersion.create({
        data: {
          fileId: file.id,
          projectId: req.params.projectId,
          authorId: req.user!.id,
          content: existing.content,
          message: 'Auto-save checkpoint',
        },
      });
    }

    return ok(res, file);
  }),
);

filesRouter.delete(
  '/:fileId',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'EDITOR');
    await prisma.file.deleteMany({
      where: { id: req.params.fileId, projectId: req.params.projectId },
    });
    return ok(res, { deleted: true });
  }),
);

filesRouter.post(
  '/folders',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const input = createFolderSchema.parse(req.body);
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'EDITOR');
    const folder = await prisma.folder.create({
      data: {
        name: input.name,
        path: input.path,
        parentId: input.parentId ?? null,
        projectId: req.params.projectId,
      },
    });
    return ok(res, folder, undefined, 201);
  }),
);

filesRouter.patch(
  '/folders/:folderId',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'EDITOR');
    const name = String(req.body.name ?? '');
    const path = String(req.body.path ?? '');
    if (!name || !path) throw new AppError('name and path required', 400, 'VALIDATION');
    const folder = await prisma.folder.update({
      where: { id: req.params.folderId },
      data: { name, path },
    });
    return ok(res, folder);
  }),
);

filesRouter.delete(
  '/folders/:folderId',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'EDITOR');
    await prisma.folder.delete({ where: { id: req.params.folderId } });
    return ok(res, { deleted: true });
  }),
);

filesRouter.get(
  '/:fileId/versions',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    await getProjectAccess(req.params.projectId, req.user!.id);
    const versions = await prisma.fileVersion.findMany({
      where: { fileId: req.params.fileId, projectId: req.params.projectId },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return ok(res, versions);
  }),
);

filesRouter.post(
  '/:fileId/versions/:versionId/restore',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const { role } = await getProjectAccess(req.params.projectId, req.user!.id);
    assertRole(role, 'EDITOR');
    const version = await prisma.fileVersion.findFirst({
      where: {
        id: req.params.versionId,
        fileId: req.params.fileId,
        projectId: req.params.projectId,
      },
    });
    if (!version) throw new AppError('Version not found', 404, 'NOT_FOUND');
    const current = await prisma.file.findUniqueOrThrow({ where: { id: req.params.fileId } });
    await prisma.fileVersion.create({
      data: {
        fileId: current.id,
        projectId: req.params.projectId,
        authorId: req.user!.id,
        content: current.content,
        message: 'Before restore',
      },
    });
    const file = await prisma.file.update({
      where: { id: current.id },
      data: {
        content: version.content,
        size: Buffer.byteLength(version.content, 'utf8'),
      },
    });
    return ok(res, file);
  }),
);
