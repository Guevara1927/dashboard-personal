export interface AuthUser {
  id: string;
  email: string;
  name: string;
  roles: string[]; // keys de rol: ADMIN, GESTOR, ...
  permissions: string[]; // keys de permiso: task:create, ...
  isAdmin: boolean;
}

export interface JwtAccessPayload {
  sub: string;
  email: string;
  name: string;
  type: 'access';
}

export interface JwtRefreshPayload {
  sub: string;
  jti: string;
  type: 'refresh';
}
