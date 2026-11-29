import { createContext, ReactNode, useState } from "react";
import { authApi } from "../api/authApi";
import { IAuthService } from "../services/IAuthService";
import {
    AuthResponse,
    LoginRequest,
    RegisterRequest,
} from "../types/auth.types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthContextValue {
  user: AuthResponse | null;
  loading: boolean;
  error: string | null;
  login: (credentials: LoginRequest) => Promise<AuthResponse | null>;
  register: (
    payload: RegisterRequest,
    confirmPassword: string,
  ) => Promise<AuthResponse | null>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  service?: IAuthService;
}

export function AuthProvider({
  children,
  service = authApi,
}: AuthProviderProps) {
  const [user, setUser] = useState<AuthResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (
    credentials: LoginRequest,
  ): Promise<AuthResponse | null> => {
    const correoLimpio = credentials.correo.trim().toLowerCase();

    if (!correoLimpio || !credentials.password.trim()) {
      setError("Por favor ingresa tu correo y contraseña.");
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await service.login({
        correo: correoLimpio,
        password: credentials.password,
      });
      setUser(data);
      return data;
    } catch (err: any) {
      setError(err.message ?? "Error de conexión con el servidor");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const register = async (
    payload: RegisterRequest,
    confirmPassword: string,
  ): Promise<AuthResponse | null> => {
    const nombreLimpio = payload.nombre.trim();
    const correoLimpio = payload.correo.trim().toLowerCase();
    const passwordLimpio = payload.password.trim();

    if (!nombreLimpio || !correoLimpio || !passwordLimpio || !confirmPassword) {
      setError("Por favor, completa todos los campos.");
      return null;
    }

    if (!EMAIL_REGEX.test(correoLimpio)) {
      setError("Ingresa un correo electrónico válido.");
      return null;
    }

    if (passwordLimpio.length < 8) {
      setError("Tu contraseña debe tener al menos 8 caracteres.");
      return null;
    }

    if (payload.password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await service.register({
        nombre: nombreLimpio,
        correo: correoLimpio,
        password: payload.password,
      });
      setUser(data);
      return data;
    } catch (err: any) {
      setError(err.message ?? "Error de conexión con el servidor");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setError(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, error, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
