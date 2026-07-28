import { z } from 'zod';

export const apiSuccessSchema = z.object({
  success: z.literal(true),
  data: z.unknown(),
  meta: z
    .object({
      page: z.number().optional(),
      pageSize: z.number().optional(),
      total: z.number().optional(),
      totalPages: z.number().optional(),
    })
    .optional(),
});

export const apiErrorSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export type ApiSuccess<T> = {
  success: true;
  data: T;
  meta?: {
    page?: number;
    pageSize?: number;
    total?: number;
    totalPages?: number;
  };
};

export type ApiError = z.infer<typeof apiErrorSchema>;
export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
  q: z.string().optional(),
});

export type PaginationQuery = z.infer<typeof paginationSchema>;

export const projectRoleSchema = z.enum(['OWNER', 'EDITOR', 'VIEWER']);
export type ProjectRole = z.infer<typeof projectRoleSchema>;

export const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(2000).optional(),
  language: z.string().default('typescript'),
  visibility: z.enum(['PRIVATE', 'SHARED', 'PUBLIC']).default('PRIVATE'),
});

export const updateProjectSchema = createProjectSchema.partial().extend({
  isArchived: z.boolean().optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const createFileSchema = z.object({
  name: z.string().min(1).max(255),
  path: z.string().min(1).max(1000),
  folderId: z.string().optional().nullable(),
  language: z.string().default('plaintext'),
  content: z.string().default(''),
});

export const updateFileSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  path: z.string().min(1).max(1000).optional(),
  folderId: z.string().optional().nullable(),
  language: z.string().optional(),
  content: z.string().optional(),
});

export const createFolderSchema = z.object({
  name: z.string().min(1).max(255),
  path: z.string().min(1).max(1000),
  parentId: z.string().optional().nullable(),
});

export const createMessageSchema = z.object({
  content: z.string().min(1).max(10000),
  emoji: z.string().max(32).optional(),
  attachmentUrl: z.string().url().optional(),
  attachmentType: z.string().optional(),
  attachmentName: z.string().optional(),
});

export const createCommentSchema = z.object({
  content: z.string().min(1).max(5000),
  fileId: z.string().min(1),
  lineStart: z.number().int().min(1),
  lineEnd: z.number().int().min(1),
});

export const createCommentReplySchema = z.object({
  content: z.string().min(1).max(5000),
});

export const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['EDITOR', 'VIEWER']).default('EDITOR'),
});

export const updateProfileSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional(),
  displayName: z.string().max(100).optional().nullable(),
  bio: z.string().max(500).optional().nullable(),
  avatarUrl: z.string().url().optional().nullable(),
  theme: z.enum(['dark', 'light', 'system']).optional(),
  language: z.string().max(10).optional(),
});

export const aiActionSchema = z.enum([
  'explain',
  'generate',
  'fix',
  'optimize',
  'tests',
  'docs',
  'readme',
  'refactor',
  'explain_error',
  'performance',
  'best_practices',
]);

export const aiRequestSchema = z.object({
  action: aiActionSchema,
  code: z.string().min(1).max(100000),
  language: z.string().default('typescript'),
  prompt: z.string().max(5000).optional(),
  errorMessage: z.string().max(5000).optional(),
});

export const executeCodeSchema = z.object({
  language: z.enum(['javascript', 'typescript', 'python', 'cpp', 'java', 'html', 'css']),
  code: z.string().min(1).max(200000),
  stdin: z.string().max(10000).optional(),
  files: z
    .array(
      z.object({
        name: z.string(),
        content: z.string(),
      }),
    )
    .optional(),
});

export const searchSchema = z.object({
  q: z.string().min(1).max(200),
  type: z.enum(['all', 'projects', 'files', 'users', 'messages']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type AiAction = z.infer<typeof aiActionSchema>;
export type AiRequest = z.infer<typeof aiRequestSchema>;
export type ExecuteCodeInput = z.infer<typeof executeCodeSchema>;

export const SOCKET_EVENTS = {
  JOIN_ROOM: 'room:join',
  LEAVE_ROOM: 'room:leave',
  ROOM_USERS: 'room:users',
  YJS_UPDATE: 'yjs:update',
  YJS_SYNC: 'yjs:sync',
  AWARENESS: 'awareness:update',
  TYPING: 'typing',
  CHAT_MESSAGE: 'chat:message',
  CHAT_TYPING: 'chat:typing',
  NOTIFICATION: 'notification',
  PRESENCE: 'presence',
  COMMENT: 'comment',
  ERROR: 'error',
} as const;

export type SocketEvent = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];

export interface PresenceUser {
  id: string;
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  color: string;
  role: ProjectRole;
}

export interface CursorState {
  userId: string;
  username: string;
  color: string;
  fileId: string;
  line: number;
  column: number;
  selection?: { startLine: number; startColumn: number; endLine: number; endColumn: number };
}

export const CURSOR_COLORS = [
  '#22D3EE',
  '#34D399',
  '#FBBF24',
  '#F472B6',
  '#A78BFA',
  '#FB7185',
  '#38BDF8',
  '#4ADE80',
] as const;

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function languageFromFilename(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  const map: Record<string, string> = {
    ts: 'typescript',
    tsx: 'typescript',
    js: 'javascript',
    jsx: 'javascript',
    py: 'python',
    java: 'java',
    cpp: 'cpp',
    cc: 'cpp',
    cxx: 'cpp',
    c: 'c',
    h: 'c',
    hpp: 'cpp',
    html: 'html',
    htm: 'html',
    css: 'css',
    scss: 'scss',
    json: 'json',
    md: 'markdown',
    yml: 'yaml',
    yaml: 'yaml',
    sql: 'sql',
    go: 'go',
    rs: 'rust',
    sh: 'shell',
    bash: 'shell',
  };
  return map[ext] ?? 'plaintext';
}
