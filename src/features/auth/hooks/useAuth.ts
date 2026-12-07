import { Href } from "expo-router";
import { useContext } from "react";

import { AuthContext } from "../context/AuthContext";
import { UserRole } from "../types/auth.types";

const ROLE_ROUTES: Record<UserRole, Href> = {
  CLIENTE: "/(tabs)",
  EMPLEADO: "/(employee)",
  GERENTE: "/(admin)",
  ADMIN: "/(admin)",
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth debe usarse dentro de un AuthProvider");
  }

  const { user, isAuthenticated, isInitializing } = context;

  const role = isAuthenticated ? (user?.rol ?? null) : null;

  const isGuest = !isInitializing && !isAuthenticated;

  const isClient = role === "CLIENTE";

  const isEmployee = role === "EMPLEADO";

  const isManager = role === "GERENTE";

  const isAdmin = role === "ADMIN";

  const hasRole = (...roles: UserRole[]): boolean => {
    return role !== null && roles.includes(role);
  };

  const getRouteByRole = (rol?: UserRole | null): Href => {
    return rol ? (ROLE_ROUTES[rol] ?? "/(tabs)") : "/(tabs)";
  };

  return {
    ...context,
    role,
    isGuest,
    isClient,
    isEmployee,
    isManager,
    isAdmin,
    hasRole,
    getRouteByRole,
  };
};
