export type TaskStatus = 'PENDIENTE' | 'EN_PROGRESO' | 'EN_PAUSA' | 'COMPLETADA' | 'CANCELADA';
export type Priority = 'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE';
export type ResourceKind = 'LINK' | 'ARCHIVO';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  roles: string[];
  permissions: string[];
  isAdmin: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: { id: string; email: string; name: string; roles: string[] };
}

export interface Area {
  id: string;
  name: string;
  slug: string;
  color: string;
  icon: string;
  description?: string | null;
  isArchived: boolean;
  _count?: { tasks: number; agendaEvents: number; resources: number };
}

export interface LinkItem {
  id?: string;
  url: string;
  label?: string | null;
}

export interface Attachment {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: Priority;
  areaId?: string | null;
  area?: Area | null;
  dueDate?: string | null;
  estimatedMinutes?: number | null;
  actualMinutes: number;
  links: LinkItem[];
  attachments: { attachment: Attachment }[];
  createdAt: string;
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export interface AgendaEvent {
  id: string;
  title: string;
  occupation: string;
  description?: string | null;
  date: string;
  startTime?: string | null;
  endTime?: string | null;
  areaId?: string | null;
  area?: Area | null;
  taskId?: string | null;
  task?: { id: string; title: string; status: TaskStatus } | null;
  links: LinkItem[];
  attachments: { attachment: Attachment }[];
}

export interface PomodoroPreset {
  id: string;
  name: string;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  roundsBeforeLongBreak: number;
  isDefault: boolean;
}

export interface PomodoroSession {
  id: string;
  status: 'EN_CURSO' | 'COMPLETADA' | 'CANCELADA';
  startedAt: string;
  endedAt?: string | null;
  focusSeconds: number;
  completedRounds: number;
  note?: string | null;
  preset?: PomodoroPreset | null;
  task?: { id: string; title: string } | null;
}

export interface MusicLink {
  id: string;
  title: string;
  url: string;
  youtubeId: string;
  position: number;
}

export interface Resource {
  id: string;
  kind: ResourceKind;
  title: string;
  description?: string | null;
  url?: string | null;
  attachmentId?: string | null;
  attachment?: Attachment | null;
  areaId?: string | null;
  area?: Area | null;
  tags: { tag: { id: string; name: string; color: string } }[];
  createdAt: string;
}

export interface WikiCategory {
  id: string;
  name: string;
  slug: string;
  position: number;
  _count?: { pages: number };
}

export interface WikiPageSummary {
  id: string;
  title: string;
  slug: string;
  summary?: string | null;
  isPublished: boolean;
  position: number;
  updatedAt: string;
  category?: { id: string; name: string; slug: string } | null;
}

export interface WikiPage extends WikiPageSummary {
  contentMarkdown: string;
  categoryId?: string | null;
  attachments: { attachment: Attachment }[];
}

export interface DashboardStats {
  generatedAt: ClockInfo;
  week: {
    start: string;
    end: string;
    currentWeekday: number;
    dayProgress: number;
    completed: number;
    planned: number;
    progressPercent: number;
    dueThisWeek: number;
    focusMinutes: number;
  };
  tasks: {
    total: number;
    pendientes: number;
    enProgreso: number;
    enPausa: number;
    completadas: number;
    canceladas: number;
    vencidas: number;
  };
  areas: { id: string; name: string; color: string; icon: string; taskCount: number }[];
}

export interface ClockInfo {
  timezone: string;
  iso: string;
  localISO: string;
  localDate: string;
  weekday: number;
  offsetMinutes: number;
}

export interface RoleInfo {
  id: string;
  key: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  users: number;
  permissions: string[];
}

export interface PermissionInfo {
  id: string;
  key: string;
  group: string;
  description: string;
}

export interface UserInfo {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  timezone: string;
  createdAt: string;
  roles: { role: { id: string; key: string; name: string } }[];
}
