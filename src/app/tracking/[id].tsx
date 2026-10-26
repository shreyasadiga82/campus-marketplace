import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { db } from '@/services/database';
import { Order } from '@/types/marketplace';
import { useAuthStore } from '@/store/authStore';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Timeline } from '@/components/orders/Timeline';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (id) {
      db.getOrderById(id)
        .then((ord) => {
          setOrder(ord);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading order tracking..." />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.center}>
        <Text>Order not found</Text>
      </View>
    );
  }

  const isBuyer = user?.id === order.buyer_id;
  const isSeller = user?.id === order.seller_id;

  const handleConfirmReceived = async () => {
    Alert.alert(
      'Confirm Physical Item Received',
      'Have you met the seller, inspected the item in person, and received it in good condition? This will release the escrow payment of ₹' +
        order.total_amount +
        ' to the seller.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Item Received',
          onPress: async () => {
            setActionLoading(true);
            try {
              const updated = await db.updateOrderStatus(
                order.id,
                'completed',
                'Item exchanged in person on campus. Escrow payment released.'
              );
              setOrder(updated);
              Alert.alert('Exchange Completed!', 'Thank you! The payment has been released to the seller.');
            } catch {
              Alert.alert('Error', 'Failed to update order status');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleSellerConfirm = async () => {
    setActionLoading(true);
    try {
      const updated = await db.updateOrderStatus(
        order.id,
        'ready_for_meetup',
        'Seller confirmed item readiness for campus exchange.'
      );
      setOrder(updated);
      Alert.alert('Order Confirmed', 'Please proceed to the agreed campus meetup location.');
    } catch {
      Alert.alert('Error', 'Failed to confirm order');
    } finally {
      setActionLoading(false);
    }
  };

  const handleChat = async () => {
    const otherUserId = isBuyer ? order.seller_id : order.buyer_id;
    const conv = await db.getOrCreateConversation(order.listing_id, otherUserId);
    router.push(`/chat/${conv.id}`);
  };

  const imageUrl =
    order.listing?.images?.[0] ||
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Order Header Card */}
        <Card style={styles.headerCard}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.orderLabel}>Order Number</Text>
              <Text style={styles.orderNumber}>#{order.order_number}</Text>
            </View>
            <Badge
              label={order.status.replace(/_/g, ' ').toUpperCase()}
              variant={
                order.status === 'completed'
                  ? 'success'
                  : order.status === 'refunded'
                  ? 'neutral'
                  : order.status === 'return_requested'
                  ? 'danger'
                  : 'primary'
              }
              size="md"
            />
          </View>

          <View style={styles.itemRow}>
            <Image source={{ uri: imageUrl }} style={styles.productThumb} />
            <View style={styles.productDetails}>
              <Text numberOfLines={2} style={styles.productTitle}>
                {order.listing?.title || 'Campus Item'}
              </Text>
              <Text style={styles.productPrice}>₹{order.total_amount.toLocaleString()}</Text>
              <Text style={styles.roleSubtext}>
                {isBuyer ? `Seller: ${order.seller?.full_name}` : `Buyer: ${order.buyer?.full_name}`}
              </Text>
            </View>
          </View>
        </Card>

        {/* Visual Timeline Tracking */}
        <Text style={styles.sectionTitle}>Order Progress</Text>
        <Card style={styles.timelineCard}>
          <Timeline currentStatus={order.status} events={order.tracking_events} />
        </Card>

        {/* Campus Meetup Agreement Card */}
        {order.meetup && (
          <>
            <Text style={styles.sectionTitle}>Campus Meetup Details</Text>
            <Card style={styles.meetupCard}>
              <View style={styles.meetupHeader}>
                <MaterialCommunityIcons name="map-marker-radius" size={22} color="#2563EB" />
                <Text style={styles.meetupTitle}>Physical Exchange Location</Text>
              </View>

              <Text style={styles.meetupLocation}>{order.meetup.location}</Text>

              <View style={styles.meetupMetaRow}>
                <View style={styles.metaItem}>
                  <Feather name="calendar" size={14} color="#6B7280" />
                  <Text style={styles.metaText}>{order.meetup.meetup_date}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Feather name="clock" size={14} color="#6B7280" />
                  <Text style={styles.metaText}>{order.meetup.meetup_time}</Text>
                </View>
              </View>

              {order.meetup.notes ? (
                <Text style={styles.meetupNotes}>Note: {order.meetup.notes}</Text>
              ) : null}

              <TouchableOpacity onPress={handleChat} style={styles.chatActionBtn}>
                <MaterialCommunityIcons name="chat-outline" size={16} color="#2563EB" />
                <Text style={styles.chatActionText}>
                  Message {isBuyer ? 'Seller' : 'Buyer'} about Meetup
                </Text>
              </TouchableOpacity>
            </Card>
          </>
        )}

        {/* Payment & Escrow Card */}
        <Text style={styles.sectionTitle}>Payment & Escrow Protection</Text>
        <Card style={styles.paymentCard}>
          <View style={styles.paymentRow}>
            <Text style={styles.payLabel}>Payment Method</Text>
            <Text style={styles.payValue}>UPI ({order.payment?.upi_id || 'Campus UPI'})</Text>
          </View>
          <View style={styles.paymentRow}>
            <Text style={styles.payLabel}>Transaction Ref</Text>
            <Text style={styles.payValue}>{order.payment?.transaction_ref || 'UPI/TXN'}</Text>
          </View>
          <View style={styles.paymentRow}>
            <Text style={styles.payLabel}>Escrow Status</Text>
            <Badge
              label={order.status === 'completed' ? 'Funds Released' : 'Held in Safe Escrow'}
              variant={order.status === 'completed' ? 'success' : 'primary'}
              size="sm"
            />
          </View>
        </Card>

        {/* Order Actions */}
        <View style={styles.actionButtonsCol}>
          {order.status === 'payment_success' && isSeller && (
            <Button
              title="Confirm Item Availability & Prepare Meetup"
              loading={actionLoading}
              onPress={handleSellerConfirm}
              style={{ marginBottom: 10 }}
            />
          )}

          {order.status === 'ready_for_meetup' && isBuyer && (
            <Button
              title="Confirm Received & Release Payment"
              loading={actionLoading}
              onPress={handleConfirmReceived}
              style={{ marginBottom: 10 }}
            />
          )}

          {order.status === 'completed' && isBuyer && (
            <Button
              title="Request Return / Refund"
              variant="outline"
              onPress={() => router.push(`/returns/${order.id}`)}
              style={{ marginBottom: 10 }}
            />
          )}
        </View>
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
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  headerCard: {
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderLabel: {
    fontSize: 11,
    color: '#6B7280',
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  itemRow: {
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
  },
  productThumb: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  productDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  productTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  productPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 2,
  },
  roleSubtext: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
    marginTop: 6,
  },
  timelineCard: {
    marginBottom: 16,
  },
  meetupCard: {
    marginBottom: 16,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  meetupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  meetupTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  meetupLocation: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  meetupMetaRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '500',
  },
  meetupNotes: {
    fontSize: 12,
    color: '#3B82F6',
    marginTop: 6,
  },
  chatActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 12,
  },
  chatActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },
  paymentCard: {
    marginBottom: 20,
    gap: 8,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  payLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  payValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
  },
  actionButtonsCol: {
    marginTop: 8,
  },
});
