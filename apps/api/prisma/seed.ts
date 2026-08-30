/**
 * Seed idempotente: roles, permisos, administrador principal, áreas base,
 * presets de Pomodoro y algunos datos de ejemplo.
 *
 * Ejecuta:  pnpm db:seed
 */
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

/** Catálogo de permisos: `<recurso>:<acción>`. */
const RESOURCES = [
  'area',
  'task',
  'agenda',
  'pomodoro',
  'music',
  'resource',
  'wiki',
  'attachment',
] as const;

const ACTIONS = ['create', 'read', 'update', 'delete'] as const;

const EXTRA_PERMISSIONS: { key: string; group: string; description: string }[] = [
  { key: 'user:create', group: 'user', description: 'Crear usuarios' },
  { key: 'user:read', group: 'user', description: 'Ver usuarios' },
  { key: 'user:update', group: 'user', description: 'Editar usuarios' },
  { key: 'user:delete', group: 'user', description: 'Eliminar usuarios' },
  { key: 'role:read', group: 'role', description: 'Ver roles y permisos' },
  { key: 'role:manage', group: 'role', description: 'Crear/editar roles y asignar permisos' },
  { key: 'stats:read', group: 'stats', description: 'Ver estadísticas y progreso' },
  { key: 'audit:read', group: 'audit', description: 'Ver el registro de auditoría' },
];

function buildPermissionCatalog() {
  const generated = RESOURCES.flatMap((r) =>
    ACTIONS.map((a) => ({
      key: `${r}:${a}`,
      group: r,
      description: `${a.toUpperCase()} sobre ${r}`,
    })),
  );
  return [...generated, ...EXTRA_PERMISSIONS];
}

/** Matriz de roles → conjuntos de permisos. */
function permissionsForRole(roleKey: string, allKeys: string[]): string[] {
  switch (roleKey) {
    case 'ADMIN':
      return allKeys; // todos los permisos
    case 'GESTOR':
      return allKeys.filter(
        (k) =>
          !k.startsWith('user:') &&
          !k.startsWith('role:') &&
          k !== 'audit:read',
      );
    case 'ESTUDIANTE':
      return allKeys.filter((k) => {
        const [res, act] = k.split(':');
        if (['task', 'agenda', 'pomodoro', 'music', 'resource'].includes(res)) return true;
        if (res === 'wiki' && ['read'].includes(act)) return true;
        if (res === 'area' && act === 'read') return true;
        if (res === 'attachment') return true;
        if (k === 'stats:read') return true;
        return false;
      });
    case 'INVITADO':
      return allKeys.filter((k) => k.endsWith(':read'));
    default:
      return [];
  }
}

const ROLES: { key: string; name: string; description: string }[] = [
  { key: 'ADMIN', name: 'Administrador', description: 'Acceso total al sistema' },
  { key: 'GESTOR', name: 'Gestor', description: 'Gestiona su contenido y el de las áreas asignadas' },
  { key: 'ESTUDIANTE', name: 'Estudiante', description: 'Gestiona sus tareas, agenda, pomodoro y recursos' },
  { key: 'INVITADO', name: 'Invitado', description: 'Solo lectura' },
];

async function main() {
  console.log('▶ Sembrando permisos...');
  const catalog = buildPermissionCatalog();
  for (const p of catalog) {
    await prisma.permission.upsert({
      where: { key: p.key },
      update: { group: p.group, description: p.description },
      create: p,
    });
  }
  const allKeys = catalog.map((p) => p.key);

  console.log('▶ Sembrando roles...');
  for (const r of ROLES) {
    const role = await prisma.role.upsert({
      where: { key: r.key },
      update: { name: r.name, description: r.description, isSystem: true },
      create: { ...r, isSystem: true },
    });

    const wanted = permissionsForRole(r.key, allKeys);
    const perms = await prisma.permission.findMany({ where: { key: { in: wanted } } });

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: perms.map((perm) => ({ roleId: role.id, permissionId: perm.id })),
      skipDuplicates: true,
    });
  }

  console.log('▶ Creando administrador principal...');
  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@dashboard.local';
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin123!cambia';
  const adminName = process.env.ADMIN_NAME ?? 'Administrador Principal';
  const timezone = process.env.APP_TIMEZONE ?? 'America/Bogota';

  const passwordHash = await argon2.hash(adminPassword, { type: argon2.argon2id });

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: adminName, isActive: true, timezone },
    create: { email: adminEmail, name: adminName, passwordHash, timezone },
  });

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { key: 'ADMIN' } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: adminRole.id } },
    update: {},
    create: { userId: admin.id, roleId: adminRole.id },
  });

  console.log('▶ Áreas base...');
  const baseAreas = [
    { name: 'Trabajo', slug: 'trabajo', color: '#0ea5e9', icon: 'briefcase' },
    { name: 'Universidad', slug: 'universidad', color: '#8b5cf6', icon: 'graduation-cap' },
    { name: 'Personal', slug: 'personal', color: '#22c55e', icon: 'user' },
  ];
  const areas: Record<string, string> = {};
  for (const a of baseAreas) {
    const area = await prisma.area.upsert({
      where: { ownerId_slug: { ownerId: admin.id, slug: a.slug } },
      update: { name: a.name, color: a.color, icon: a.icon },
      create: { ...a, ownerId: admin.id },
    });
    areas[a.slug] = area.id;
  }

  console.log('▶ Presets de Pomodoro...');
  const presets = [
    { name: 'Corto (15/5)', focusMinutes: 15, shortBreakMinutes: 5, longBreakMinutes: 10, isDefault: false },
    { name: 'Clásico (25/5)', focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, isDefault: true },
    { name: 'Profundo (50/10)', focusMinutes: 50, shortBreakMinutes: 10, longBreakMinutes: 20, isDefault: false },
  ];
  for (const p of presets) {
    await prisma.pomodoroPreset.upsert({
      where: { ownerId_name: { ownerId: admin.id, name: p.name } },
      update: p,
      create: { ...p, ownerId: admin.id },
    });
  }

  console.log('▶ Datos de ejemplo...');
  const existingTasks = await prisma.task.count({ where: { ownerId: admin.id } });
  if (existingTasks === 0) {
    await prisma.task.createMany({
      data: [
        {
          ownerId: admin.id,
          areaId: areas['trabajo'],
          title: 'Revisar tickets del sprint',
          description: 'Depurar el backlog y priorizar para la semana.',
          status: 'EN_PROGRESO',
          priority: 'ALTA',
          startedAt: new Date(),
          estimatedMinutes: 120,
        },
        {
          ownerId: admin.id,
          areaId: areas['universidad'],
          title: 'Entrega parcial — Bases de Datos',
          description: 'Diagrama entidad-relación normalizado + script SQL.',
          status: 'PENDIENTE',
          priority: 'URGENTE',
          dueDate: new Date(Date.now() + 3 * 864e5),
        },
        {
          ownerId: admin.id,
          areaId: areas['personal'],
          title: 'Rutina de ejercicio',
          status: 'EN_PAUSA',
          priority: 'MEDIA',
          pausedAt: new Date(),
        },
        {
          ownerId: admin.id,
          areaId: areas['trabajo'],
          title: 'Documentar API de pagos',
          status: 'COMPLETADA',
          priority: 'MEDIA',
          completedAt: new Date(),
          actualMinutes: 90,
        },
      ],
    });

    await prisma.wikiCategory.upsert({
      where: { ownerId_slug: { ownerId: admin.id, slug: 'guias' } },
      update: {},
      create: { ownerId: admin.id, name: 'Guías', slug: 'guias', position: 0 },
    });
    const cat = await prisma.wikiCategory.findUniqueOrThrow({
      where: { ownerId_slug: { ownerId: admin.id, slug: 'guias' } },
    });
    await prisma.wikiPage.upsert({
      where: { ownerId_slug: { ownerId: admin.id, slug: 'bienvenida' } },
      update: {},
      create: {
        ownerId: admin.id,
        categoryId: cat.id,
        title: 'Bienvenida a Wikiper',
        slug: 'bienvenida',
        summary: 'Cómo usar la wiki de paso a pasos.',
        contentMarkdown: [
          '# Bienvenida a Wikiper',
          '',
          'Wikiper guarda tus **paso a pasos** en Markdown y los renderiza aquí.',
          '',
          '## Ejemplo de checklist',
          '',
          '1. Abrir el dashboard',
          '2. Ir a la sección **Wikiper**',
          '3. Crear una página nueva y pegar tu Markdown',
          '',
          '```bash',
          'pnpm dev',
          '```',
          '',
          '> Consejo: usa encabezados `##` para que aparezcan en la tabla de contenidos.',
        ].join('\n'),
      },
    });
  }

  console.log('✅ Seed completado.');
  console.log(`   Admin: ${adminEmail}  /  (contraseña definida en ADMIN_PASSWORD)`);
}

main()
  .catch((e) => {
    console.error('❌ Error en el seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
