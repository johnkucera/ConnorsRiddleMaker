import React from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Tabs, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PrizeCompanion from '../../components/PrizeCompanion';
import ChallengeRound from '../../components/ChallengeRound';
import { companions } from '../../constants/Rewards';
import { RewardsProvider, useRewards } from '../../hooks/useRewards';
import { StreakProvider } from '../../hooks/useStreak';

const tabBarHeight = 85;

function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
}) {
  return <FontAwesome size={24} style={{ marginBottom: -3 }} {...props} />;
}

function CompanionDock() {
  const { rewards } = useRewards();
  const { right } = useSafeAreaInsets();
  const pathname = usePathname();
  const id = rewards.companion;
  if (!id || pathname === '/shop' || pathname === '/tokens') return null;

  return (
    <View style={[styles.companionDock, { right: right + 10 }]}>
      <PrizeCompanion key={id} companion={companions[id]} />
    </View>
  );
}

export default function TabLayout() {
  const tabs = (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#7C3AED',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 0,
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          height: tabBarHeight,
          paddingBottom: 25,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontWeight: '700',
          fontSize: 11,
        },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <TabBarIcon name="home" color={color} />,
        }}
      />
      <Tabs.Screen
        name="browse"
        options={{
          title: 'Browse',
          tabBarIcon: ({ color }) => <TabBarIcon name="th-large" color={color} />,
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: 'Favorites',
          tabBarIcon: ({ color }) => <TabBarIcon name="heart" color={color} />,
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Shop',
          tabBarIcon: ({ color }) => <TabBarIcon name="star" color={color} />,
        }}
      />
      <Tabs.Screen
        name="tokens"
        options={{
          title: 'Tokens',
          tabBarIcon: ({ color }) => <TabBarIcon name="ticket" color={color} />,
        }}
      />
    </Tabs>
  );

  return (
    <StreakProvider>
      <RewardsProvider>
        <View style={styles.layout}>
          {tabs}
          <CompanionDock />
          <ChallengeRound />
        </View>
      </RewardsProvider>
    </StreakProvider>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1 },
  companionDock: { position: 'absolute', bottom: tabBarHeight + 8, zIndex: 2 },
});
