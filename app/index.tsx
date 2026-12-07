import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { useAuth } from "../src/features/auth/hooks/useAuth";

export default function Index() {
  const { role, isInitializing, getRouteByRole } = useAuth();

  if (isInitializing) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <Redirect href={getRouteByRole(role)} />;
}
