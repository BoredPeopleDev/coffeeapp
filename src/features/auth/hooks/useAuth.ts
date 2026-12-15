import type { Href } from "expo-router";
import { useContext } from "react";

import { AuthContext } from "../context/AuthContext";

import type { UserRole } from "../types/auth.types";

const ROLE_ROUTES: Record<UserRole, Href> = {
  CLIENTE: "/(tabs)",
  EMPLEADO: "/(employee)",
  GERENTE: "/(manager)",
  ADMIN: "/",
};

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider.");
  }

  const { user, isAuthenticated, isInitializing } = context;

  const role = isAuthenticated ? (user?.rol ?? null) : null;

  const tipoSesion = isAuthenticated ? (user?.tipoSesion ?? null) : null;

  const isGuest = !isInitializing && !isAuthenticated;

  const isClient = role === "CLIENTE";

  const isEmployee = role === "EMPLEADO";

  const isManager = role === "GERENTE";

  const isAdmin = role === "ADMIN";

  // Empleado autenticado mediante correo
  // y contraseña, sin sesión operativa.
  const isNormalEmployee = isEmployee && tipoSesion === "NORMAL";

  // Empleado autenticado mediante
  // la apertura de un turno operativo.
  const isOperationalEmployee = isEmployee && tipoSesion === "OPERATIVA";

  // Datos de la sesión operativa actual.
  const operationalSession =
    isAuthenticated && user?.tipoSesion === "OPERATIVA" ? user : null;

  const turnoId = operationalSession?.turnoId ?? null;

  const empleadoId = operationalSession?.empleadoId ?? null;

  const sucursalId = operationalSession?.sucursalId ?? null;

  const gerenteId = operationalSession?.gerenteId ?? null;

  const hasRole = (...roles: UserRole[]): boolean => {
    return role !== null && roles.includes(role);
  };

  const getRouteByRole = (rol?: UserRole | null): Href => {
    return rol ? (ROLE_ROUTES[rol] ?? "/(tabs)") : "/(tabs)";
  };

  return {
    ...context,

    role,
    tipoSesion,

    isGuest,
    isClient,
    isEmployee,
    isManager,
    isAdmin,

    isNormalEmployee,
    isOperationalEmployee,

    operationalSession,

    turnoId,
    empleadoId,
    sucursalId,
    gerenteId,

    hasRole,
    getRouteByRole,
  };
}
