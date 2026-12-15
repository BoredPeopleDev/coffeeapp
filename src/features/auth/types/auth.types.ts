export type UserRole = "ADMIN" | "GERENTE" | "EMPLEADO" | "CLIENTE";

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

// Respuesta del endpoint de apertura de turno.
export interface AbrirTurnoResponse extends AuthResponse {
  rol: "EMPLEADO";
  tipoSesion: "OPERATIVA";

  turnoId: number;
  empleadoId: number;
  sucursalId: number;
  gerenteId: number;

  fechaInicio: string;
}

// Sesión tradicional almacenada localmente.
export interface AuthNormalSession extends AuthResponse {
  tipoSesion: "NORMAL";
  expiresAt: number;
}

// Sesión operativa almacenada localmente.
export interface AuthOperationalSession extends AbrirTurnoResponse {
  expiresAt: number;
}

// Unión de las sesiones admitidas.
export type AuthSession = AuthNormalSession | AuthOperationalSession;

// Respuestas que pueden generar una sesión.
export type AuthSessionResponse = AuthResponse | AbrirTurnoResponse;
