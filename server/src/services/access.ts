import type { ProjectRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/http.js';

const roleRank: Record<ProjectRole, number> = {
  VIEWER: 1,
  EDITOR: 2,
  OWNER: 3,
};

export async function getProjectAccess(projectId: string, userId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: { where: { userId } },
    },
  });
  if (!project) throw new AppError('Project not found', 404, 'NOT_FOUND');

  if (project.ownerId === userId) {
    return { project, role: 'OWNER' as ProjectRole };
  }

  const membership = project.members[0];
  if (!membership) {
    if (project.visibility === 'PUBLIC') {
      return { project, role: 'VIEWER' as ProjectRole };
    }
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  return { project, role: membership.role };
}

export function assertRole(role: ProjectRole, minimum: ProjectRole) {
  if (roleRank[role] < roleRank[minimum]) {
    throw new AppError('Insufficient permissions', 403, 'FORBIDDEN');
  }
}
