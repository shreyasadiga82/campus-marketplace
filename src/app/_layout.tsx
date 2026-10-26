import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '@/store/authStore';

export default function RootLayout() {
  const { initAuth } = useAuthStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#F9FAFB' },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/register" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/otp" options={{ headerShown: false }} />
        <Stack.Screen
          name="product/[id]"
          options={{
            headerShown: true,
            title: 'Product Details',
            headerBackTitle: 'Back',
            headerTintColor: '#2563EB',
          }}
        />
        <Stack.Screen
          name="checkout/[id]"
          options={{
            headerShown: true,
            title: 'Checkout & UPI Payment',
            headerTintColor: '#2563EB',
          }}
        />
        <Stack.Screen
          name="tracking/[id]"
          options={{
            headerShown: true,
            title: 'Order Tracking & Meetup',
            headerTintColor: '#2563EB',
          }}
        />
        <Stack.Screen
          name="returns/[id]"
          options={{
            headerShown: true,
            title: 'Request Return',
            headerTintColor: '#2563EB',
          }}
        />
        <Stack.Screen
          name="report/[id]"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: 'Report Listing',
            headerTintColor: '#DC2626',
          }}
        />
        <Stack.Screen
          name="chat/index"
          options={{
            headerShown: true,
            title: 'Messages',
            headerTintColor: '#2563EB',
          }}
        />
        <Stack.Screen
          name="chat/[id]"
          options={{
            headerShown: true,
            title: 'Chat with Seller',
            headerTintColor: '#2563EB',
          }}
        />
        <Stack.Screen
          name="notifications/index"
          options={{
            headerShown: true,
            title: 'Notifications',
            headerTintColor: '#2563EB',
          }}
        />
        <Stack.Screen
          name="wishlist/index"
          options={{
            headerShown: true,
            title: 'My Wishlist',
            headerTintColor: '#2563EB',
          }}
        />
        <Stack.Screen
          name="my-listings/index"
          options={{
            headerShown: true,
            title: 'My Listings',
            headerTintColor: '#2563EB',
          }}
        />
        <Stack.Screen
          name="admin/index"
          options={{
            headerShown: true,
            title: 'Admin Dashboard',
            headerTintColor: '#2563EB',
          }}
        />
        <Stack.Screen
          name="admin/reports"
          options={{
            headerShown: true,
            title: 'Moderation Reports',
            headerTintColor: '#DC2626',
          }}
        />
        <Stack.Screen
          name="admin/verifications"
          options={{
            headerShown: true,
            title: 'Human Verifications Queue',
            headerTintColor: '#7E22CE',
          }}
        />
        <Stack.Screen
          name="admin/users"
          options={{
            headerShown: true,
            title: 'User Management',
            headerTintColor: '#2563EB',
          }}
        />
        <Stack.Screen
          name="admin/categories"
          options={{
            headerShown: true,
            title: 'Manage Categories',
            headerTintColor: '#2563EB',
          }}
        />
      </Stack>
    </>
  );
}
