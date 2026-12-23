import { Stack } from 'expo-router';
import { color, headingFamily } from 'melda-shared/ui/tokens';

// A detail page opened directly (a link, a refresh) still gets the list beneath
// it, so its header has a back button.
export const unstable_settings = { initialRouteName: 'index' };

export default function ReviewsStack() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: color.appBg },
        headerShadowVisible: false,
        headerTintColor: color.accent,
        headerTitleStyle: { color: color.ink, fontFamily: headingFamily },
        contentStyle: { backgroundColor: color.appBg },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
