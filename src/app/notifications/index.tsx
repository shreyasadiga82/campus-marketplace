import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { db } from '@/services/database';
import { NotificationItem } from '@/types/marketplace';
import { useAuthStore } from '@/store/authStore';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function NotificationsScreen() {
  const { user } = useAuthStore();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      db.getNotifications(user.id)
        .then((items) => {
          setNotifications(items);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleMarkAllRead = async () => {
    if (!user) return;
    await db.markAllNotificationsRead(user.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleNotificationPress = async (item: NotificationItem) => {
    await db.markNotificationRead(item.id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
    );

    if (item.reference_type === 'order' && item.reference_id) {
      router.push(`/tracking/${item.reference_id}`);
    } else if (item.reference_type === 'listing' && item.reference_id) {
      router.push(`/product/${item.reference_id}`);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'payment_success':
        return <MaterialCommunityIcons name="shield-check" size={22} color="#059669" />;
      case 'product_purchased':
        return <MaterialCommunityIcons name="shopping-outline" size={22} color="#2563EB" />;
      case 'listing_approved':
        return <MaterialCommunityIcons name="check-decagram" size={22} color="#7E22CE" />;
      case 'listing_rejected':
        return <MaterialCommunityIcons name="alert-circle-outline" size={22} color="#DC2626" />;
      case 'refund_processed':
        return <MaterialCommunityIcons name="cash-refund" size={22} color="#059669" />;
      default:
        return <MaterialCommunityIcons name="bell-ring-outline" size={22} color="#4B5563" />;
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading notifications..." />
      </View>
    );
  }

  if (notifications.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState
          iconName="bell-sleep-outline"
          title="No notifications"
          description="Updates regarding your campus orders, verifications, and payments will appear here."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {notifications.some((n) => !n.is_read) && (
        <View style={styles.topBar}>
          <TouchableOpacity onPress={handleMarkAllRead}>
            <Text style={styles.markAllReadText}>Mark all as read</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.content}>
        {notifications.map((item) => (
          <TouchableOpacity
            key={item.id}
            activeOpacity={0.8}
            onPress={() => handleNotificationPress(item)}>
            <Card style={item.is_read ? styles.notifCard : styles.notifCardUnreadCombined}>
              <View style={styles.iconCol}>{getNotificationIcon(item.type)}</View>
              <View style={styles.textCol}>
                <View style={styles.titleRow}>
                  <Text style={styles.title}>{item.title}</Text>
                  {!item.is_read && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.message}>{item.message}</Text>
                <Text style={styles.time}>
                  {new Date(item.created_at).toLocaleDateString()} at{' '}
                  {new Date(item.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            </Card>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  markAllReadText: {
    fontSize: 13,
    color: '#2563EB',
    fontWeight: '600',
  },
  content: {
    padding: 16,
  },
  notifCard: {
    flexDirection: 'row',
    padding: 14,
    marginBottom: 10,
  },
  notifCardUnreadCombined: {
    flexDirection: 'row',
    padding: 14,
    marginBottom: 10,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  iconCol: {
    marginRight: 12,
    marginTop: 2,
  },
  textCol: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563EB',
  },
  message: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 18,
    marginTop: 3,
  },
  time: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 6,
  },
});
