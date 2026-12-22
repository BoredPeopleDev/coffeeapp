import type { Href } from "expo-router";
import { useContext } from "react";

import { AuthContext } from "../context/AuthContext";

import type { UserRole } from "../types/auth.types";

const ROLE_ROUTES: Record<UserRole, Href> = {
  CLIENTE: "/(tabs)",
  EMPLEADO: "/(employee)",
  GERENTE: "/(manager)",
  SUPERVISOR: "/(supervisor)",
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
  const isSupervisor = role === "SUPERVISOR";
  const isAdmin = role === "ADMIN";

  const isNormalEmployee = isEmployee && tipoSesion === "NORMAL";

  const isOperationalEmployee = isEmployee && tipoSesion === "OPERATIVA";

  const operationalSession =
    isAuthenticated && user?.tipoSesion === "OPERATIVA" ? user : null;

  const turnoId = operationalSession?.turnoId ?? null;
  const empleadoId = operationalSession?.empleadoId ?? null;
  const sucursalId = operationalSession?.sucursalId ?? null;
  const gerenteId = operationalSession?.gerenteId ?? null;
  const supervisorId = operationalSession?.supervisorId ?? null;

  const isSupervisorOperationalSession =
    isOperationalEmployee && supervisorId !== null && gerenteId === null;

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
    isSupervisor,
    isAdmin,

    isNormalEmployee,
    isOperationalEmployee,
    isSupervisorOperationalSession,

    operationalSession,

    turnoId,
    empleadoId,
    sucursalId,
    gerenteId,
    supervisorId,

    hasRole,
    getRouteByRole,
  };
}
