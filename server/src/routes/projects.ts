import { Router } from 'express';
import {
  createProjectSchema,
  paginationSchema,
  slugify,
  updateProjectSchema,
} from '@devsync/shared';
import { prisma, assertDb } from '../lib/prisma.js';
import { asyncHandler, ok, AppError } from '../lib/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { assertRole, getProjectAccess } from '../services/access.js';

export const projectsRouter = Router();

projectsRouter.use(requireAuth);

projectsRouter.get(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const query = paginationSchema.parse(req.query);
    const filter = String(req.query.filter ?? 'all');
    const userId = req.user!.id;

    const where =
      filter === 'owned'
        ? { ownerId: userId, isArchived: false }
        : filter === 'shared'
          ? { members: { some: { userId } }, ownerId: { not: userId }, isArchived: false }
          : filter === 'starred'
            ? { starredBy: { some: { userId } }, isArchived: false }
            : filter === 'archived'
              ? {
                  OR: [{ ownerId: userId }, { members: { some: { userId } } }],
                  isArchived: true,
                }
              : filter === 'recent'
                ? {
                    OR: [{ ownerId: userId }, { members: { some: { userId } } }],
                    isArchived: false,
                  }
                : {
                    OR: [{ ownerId: userId }, { members: { some: { userId } } }],
                    isArchived: false,
                  };

    if (query.q) {
      Object.assign(where, {
        AND: [
          {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
            ],
          },
        ],
      });
    }

    const [total, items] = await Promise.all([
      prisma.project.count({ where }),
      prisma.project.findMany({
        where,
        include: {
          owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          starredBy: { where: { userId }, select: { id: true } },
          _count: { select: { members: true, files: true } },
        },
        orderBy:
          filter === 'recent'
            ? { lastOpenedAt: 'desc' }
            : { [query.sort ?? 'updatedAt']: query.order },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return ok(
      res,
      items.map((p) => ({ ...p, isStarred: p.starredBy.length > 0, starredBy: undefined })),
      {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    );
  }),
);

projectsRouter.post(
  '/',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const input = createProjectSchema.parse(req.body);
    const userId = req.user!.id;
    let slug = slugify(input.name) || 'project';
    let suffix = 0;
    while (await prisma.project.findFirst({ where: { ownerId: userId, slug } })) {
      suffix += 1;
      slug = `${slugify(input.name)}-${suffix}`;
    }

    const project = await prisma.project.create({
      data: {
        name: input.name,
        description: input.description,
        language: input.language,
        visibility: input.visibility,
        slug,
        ownerId: userId,
        members: { create: { userId, role: 'OWNER' } },
        folders: { create: { name: 'src', path: 'src' } },
        files: {
          create: [
            {
              name: 'README.md',
              path: 'README.md',
              language: 'markdown',
              content: `# ${input.name}\n\n${input.description ?? 'Created with DevSync.'}\n`,
              size: 0,
            },
            {
              name: 'main.ts',
              path: 'src/main.ts',
              language: 'typescript',
              content: `console.log('Hello from ${input.name}');\n`,
              size: 0,
            },
          ],
        },
      },
      include: {
        owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        _count: { select: { members: true, files: true } },
      },
    });

    await prisma.auditLog.create({
      data: {
        action: 'PROJECT_CREATED',
        entity: 'Project',
        entityId: project.id,
        userId,
        projectId: project.id,
      },
    });

    return ok(res, project, undefined, 201);
  }),
);

projectsRouter.get(
  '/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const { project, role } = await getProjectAccess(req.params.id, req.user!.id);
    await prisma.project.update({
      where: { id: project.id },
      data: { lastOpenedAt: new Date() },
    });
    const full = await prisma.project.findUniqueOrThrow({
      where: { id: project.id },
      include: {
        owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        members: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
        },
        starredBy: { where: { userId: req.user!.id }, select: { id: true } },
        _count: { select: { files: true, folders: true, messages: true } },
      },
    });
    return ok(res, { ...full, role, isStarred: full.starredBy.length > 0 });
  }),
);

projectsRouter.patch(
  '/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const input = updateProjectSchema.parse(req.body);
    const { role } = await getProjectAccess(req.params.id, req.user!.id);
    assertRole(role, 'OWNER');
    const project = await prisma.project.update({
      where: { id: req.params.id },
      data: input,
    });
    return ok(res, project);
  }),
);

projectsRouter.delete(
  '/:id',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const { role } = await getProjectAccess(req.params.id, req.user!.id);
    assertRole(role, 'OWNER');
    await prisma.project.delete({ where: { id: req.params.id } });
    return ok(res, { deleted: true });
  }),
);

projectsRouter.post(
  '/:id/duplicate',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const { project, role } = await getProjectAccess(req.params.id, req.user!.id);
    assertRole(role, 'VIEWER');
    const userId = req.user!.id;
    const files = await prisma.file.findMany({ where: { projectId: project.id } });
    const folders = await prisma.folder.findMany({ where: { projectId: project.id } });

    let slug = `${project.slug}-copy`;
    let n = 1;
    while (await prisma.project.findFirst({ where: { ownerId: userId, slug } })) {
      n += 1;
      slug = `${project.slug}-copy-${n}`;
    }

    const copy = await prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          name: `${project.name} (Copy)`,
          description: project.description,
          language: project.language,
          visibility: 'PRIVATE',
          slug,
          ownerId: userId,
          members: { create: { userId, role: 'OWNER' } },
        },
      });

      const folderMap = new Map<string, string>();
      for (const folder of folders.sort((a, b) => a.path.length - b.path.length)) {
        const nf = await tx.folder.create({
          data: {
            name: folder.name,
            path: folder.path,
            projectId: created.id,
            parentId: folder.parentId ? folderMap.get(folder.parentId) : null,
          },
        });
        folderMap.set(folder.id, nf.id);
      }

      for (const file of files) {
        await tx.file.create({
          data: {
            name: file.name,
            path: file.path,
            language: file.language,
            content: file.content,
            size: file.size,
            projectId: created.id,
            folderId: file.folderId ? folderMap.get(file.folderId) : null,
          },
        });
      }

      return created;
    });

    return ok(res, copy, undefined, 201);
  }),
);

projectsRouter.post(
  '/:id/star',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    await getProjectAccess(req.params.id, req.user!.id);
    await prisma.starredProject.upsert({
      where: {
        userId_projectId: { userId: req.user!.id, projectId: req.params.id },
      },
      create: { userId: req.user!.id, projectId: req.params.id },
      update: {},
    });
    return ok(res, { starred: true });
  }),
);

projectsRouter.delete(
  '/:id/star',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    await prisma.starredProject.deleteMany({
      where: { userId: req.user!.id, projectId: req.params.id },
    });
    return ok(res, { starred: false });
  }),
);

projectsRouter.post(
  '/:id/archive',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const { role } = await getProjectAccess(req.params.id, req.user!.id);
    assertRole(role, 'OWNER');
    const project = await prisma.project.update({
      where: { id: req.params.id },
      data: { isArchived: true },
    });
    return ok(res, project);
  }),
);

projectsRouter.post(
  '/join/:roomCode',
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertDb();
    const project = await prisma.project.findUnique({ where: { roomCode: req.params.roomCode } });
    if (!project) throw new AppError('Room not found', 404, 'NOT_FOUND');
    if (project.ownerId !== req.user!.id) {
      await prisma.projectMember.upsert({
        where: { projectId_userId: { projectId: project.id, userId: req.user!.id } },
        create: { projectId: project.id, userId: req.user!.id, role: 'EDITOR' },
        update: {},
      });
    }
    return ok(res, { projectId: project.id, roomCode: project.roomCode });
  }),
);
