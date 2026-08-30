import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'requiredPermissions';
/**
 * Exige uno o más permisos (`recurso:accion`) para acceder a la ruta.
 * El rol ADMIN los tiene todos por diseño (ver PermissionsGuard).
 */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
