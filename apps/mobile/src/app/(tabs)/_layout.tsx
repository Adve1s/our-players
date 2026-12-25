import { Tabs } from 'expo-router/js-tabs';
import { useColors } from '../../theme';

// The four places keep their state side by side; the bar that switches them is the root layout's, so it stays
// under the pages opened from them too.
export default function Places() {
  const c = useColors();
  return (
    <Tabs
      tabBar={() => null}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.wall } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="standings" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
