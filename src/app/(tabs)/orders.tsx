import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { db } from '@/services/database';
import { Order, OrderStatus } from '@/types/marketplace';
import { useAuthStore } from '@/store/authStore';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';

export default function OrdersScreen() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'purchases' | 'sales'>('purchases');
  const [orders, setOrders] = useState<Order[]>([]);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadOrders = useCallback(async () => {
    try {
      const all = await db.getOrders();
      setOrders(all);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const myPurchases = orders.filter((o) => o.buyer_id === user?.id || !user);
  const mySales = orders.filter((o) => o.seller_id === user?.id);

  const displayedOrders = activeTab === 'purchases' ? myPurchases : mySales;

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'payment_success':
        return <Badge label="Payment Escrowed" variant="primary" size="sm" />;
      case 'confirmed':
        return <Badge label="Seller Confirmed" variant="primary" size="sm" />;
      case 'ready_for_meetup':
        return <Badge label="Meetup Scheduled" variant="warning" size="sm" />;
      case 'completed':
        return <Badge label="Completed" variant="success" size="sm" />;
      case 'return_requested':
        return <Badge label="Return Requested" variant="danger" size="sm" />;
      case 'refunded':
        return <Badge label="Refunded via UPI" variant="neutral" size="sm" />;
      default:
        return <Badge label={status.replace(/_/g, ' ')} variant="neutral" size="sm" />;
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Orders & Exchanges</Text>
      </View>

      {/* Mode Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          onPress={() => setActiveTab('purchases')}
          style={[styles.tabItem, activeTab === 'purchases' && styles.tabItemActive]}>
          <Text style={[styles.tabText, activeTab === 'purchases' && styles.tabTextActive]}>
            My Purchases ({myPurchases.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('sales')}
          style={[styles.tabItem, activeTab === 'sales' && styles.tabItemActive]}>
          <Text style={[styles.tabText, activeTab === 'sales' && styles.tabTextActive]}>
            My Sales ({mySales.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {displayedOrders.length === 0 ? (
          <EmptyState
            iconName="receipt-text-outline"
            title={activeTab === 'purchases' ? 'No purchases yet' : 'No sales yet'}
            description={
              activeTab === 'purchases'
                ? 'Find textbooks, cycle parts, or electronics on campus and order safely with UPI escrow.'
                : 'Post your unused items in the Sell tab to start receiving buyer offers.'
            }
            actionTitle={activeTab === 'purchases' ? 'Browse Marketplace' : 'Create Listing'}
            onAction={() =>
              activeTab === 'purchases' ? router.push('/(tabs)/search') : router.push('/(tabs)/sell')
            }
          />
        ) : (
          displayedOrders.map((order) => {
            const imageUrl =
              order.listing?.images?.[0] ||
              'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80';

            return (
              <Card key={order.id} style={styles.orderCard}>
                <View style={styles.orderCardHeader}>
                  <Text style={styles.orderNumber}>#{order.order_number}</Text>
                  {getStatusBadge(order.status)}
                </View>

                <TouchableOpacity
                  onPress={() => router.push(`/tracking/${order.id}`)}
                  style={styles.itemRow}>
                  <Image source={{ uri: imageUrl }} style={styles.productImage} />
                  <View style={styles.productInfo}>
                    <Text numberOfLines={2} style={styles.productTitle}>
                      {order.listing?.title || 'Campus Product'}
                    </Text>
                    <Text style={styles.orderAmount}>₹{order.total_amount.toLocaleString()}</Text>
                    <Text style={styles.dateText}>
                      Ordered on {new Date(order.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                </TouchableOpacity>

                {order.meetup && (
                  <View style={styles.meetupBanner}>
                    <MaterialCommunityIcons name="map-marker" size={16} color="#2563EB" />
                    <Text numberOfLines={1} style={styles.meetupText}>
                      Meetup: {order.meetup.location} ({order.meetup.meetup_time})
                    </Text>
                  </View>
                )}

                <View style={styles.cardActions}>
                  <TouchableOpacity
                    onPress={() => router.push(`/tracking/${order.id}`)}
                    style={styles.trackBtn}>
                    <Text style={styles.trackBtnText}>Track Order & Meetup</Text>
                  </TouchableOpacity>

                  {order.status === 'completed' && activeTab === 'purchases' && (
                    <TouchableOpacity
                      onPress={() => router.push(`/returns/${order.id}`)}
                      style={styles.returnBtn}>
                      <Text style={styles.returnBtnText}>Return</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabItem: {
    paddingVertical: 12,
    marginRight: 20,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: '#2563EB',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  tabTextActive: {
    color: '#2563EB',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  orderCard: {
    marginBottom: 14,
    padding: 14,
  },
  orderCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4B5563',
  },
  itemRow: {
    flexDirection: 'row',
    gap: 12,
  },
  productImage: {
    width: 68,
    height: 68,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  productInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  productTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    lineHeight: 18,
  },
  orderAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 4,
  },
  dateText: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },
  meetupBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 12,
    gap: 6,
  },
  meetupText: {
    fontSize: 12,
    color: '#1D4ED8',
    fontWeight: '500',
    flex: 1,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  trackBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  trackBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  returnBtn: {
    borderWidth: 1,
    borderColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  returnBtnText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
});
