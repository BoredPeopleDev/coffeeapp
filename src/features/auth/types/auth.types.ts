export type UserRole =
  | "ADMIN"
  | "GERENTE"
  | "SUPERVISOR"
  | "EMPLEADO"
  | "CLIENTE";

export type TipoSesion = "NORMAL" | "OPERATIVA";

// Solicitud de inicio de sesión.
export interface LoginRequest {
  correo: string;
  password: string;
}

// Solicitud de registro de clientes.
export interface RegisterRequest {
  nombre: string;
  correo: string;
  password: string;
}

// Respuesta de autenticación tradicional.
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

// Datos comunes de una apertura de turno.
export interface AbrirTurnoBaseResponse extends AuthResponse {
  rol: "EMPLEADO";
  tipoSesion: "OPERATIVA";

  turnoId: number;
  empleadoId: number;
  sucursalId: number;
  fechaInicio: string;
}

// Respuesta de apertura mediante gerente.
export interface AbrirTurnoResponse extends AbrirTurnoBaseResponse {
  gerenteId: number;
}

// Respuesta de apertura mediante supervisor.
export interface AbrirTurnoSupervisorResponse extends AbrirTurnoBaseResponse {
  supervisorId: number;
}

// Sesión tradicional almacenada localmente.
export interface AuthNormalSession extends AuthResponse {
  tipoSesion: "NORMAL";
  expiresAt: number;
}

// Sesión operativa almacenada localmente.
export interface AuthOperationalSession extends AbrirTurnoBaseResponse {
  gerenteId: number | null;
  supervisorId?: number | null;
  expiresAt: number;
}

// Unión de las sesiones admitidas.
export type AuthSession = AuthNormalSession | AuthOperationalSession;

// Respuestas que pueden generar una sesión.
export type AuthSessionResponse =
  | AuthResponse
  | AbrirTurnoResponse
  | AbrirTurnoSupervisorResponse;
