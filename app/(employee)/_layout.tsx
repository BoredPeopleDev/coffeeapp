import { Stack } from "expo-router";

import { EmployeeProvider } from "../../src/features/employee/context/EmployeeContext";

export default function EmployeeLayout() {
  return (
    <EmployeeProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "fade",
          contentStyle: {
            backgroundColor: "#F8F4EE",
          },
        }}
      />
    </EmployeeProvider>
  );
}
