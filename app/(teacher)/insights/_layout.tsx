import { Stack } from 'expo-router';
import { color } from 'melda-shared/ui/tokens';
import { HeaderTitle } from '../../../src/components/HeaderTitle';

// A detail page opened directly (a link, a refresh) still gets the list beneath
// it, so its header has a back button.
export const unstable_settings = { initialRouteName: 'index' };

// Dashboard (index) uses the app's own header; drill-downs get a native header
// with a back chevron and set their own title.
export default function InsightsStack() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: color.appBg },
        headerShadowVisible: false,
        headerTintColor: color.accent,
        headerTitle: HeaderTitle,
        contentStyle: { backgroundColor: color.appBg },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
