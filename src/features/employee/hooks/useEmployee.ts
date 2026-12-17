import { useContext } from "react";

import { EmployeeContext } from "../context/EmployeeContext";

/**
 * Hook para acceder al contexto operativo del empleado.
 */
export function useEmployee() {
  const context = useContext(EmployeeContext);

  if (!context) {
    throw new Error("useEmployee debe utilizarse dentro de EmployeeProvider.");
  }

  return context;
}
