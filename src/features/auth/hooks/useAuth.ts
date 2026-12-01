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

  const getRouteByRole = (rol?: string): Href => {
    const normalizedRole = rol?.trim().toUpperCase() as UserRole;
    return ROLE_ROUTES[normalizedRole] ?? "/(tabs)";
  };

  return {
    ...context,
    getRouteByRole,
  };
};
