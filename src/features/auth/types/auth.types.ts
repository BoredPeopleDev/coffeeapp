export type UserRole = "ADMIN" | "GERENTE" | "EMPLEADO" | "CLIENTE";

export interface LoginRequest {
  correo: string;
  password: string;
}

export interface RegisterRequest {
  nombre: string;
  correo: string;
  password: string;
}

export interface AuthResponse {
  id: string;
  mensaje: string;
  nombre: string;
  correo: string;
  rol: UserRole;
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface AuthSession extends AuthResponse {
  expiresAt: number;
}
