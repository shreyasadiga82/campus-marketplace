import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { db } from '@/services/database';
import { Order } from '@/types/marketplace';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function ReturnsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
        <LoadingSpinner message="Loading order details..." />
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

  const handleSubmitReturn = async () => {
    if (reason.trim().length < 15) {
      setError('Please provide at least 15 characters explaining why you are requesting a return.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      await db.requestReturn(order.id, reason);
      Alert.alert(
        'Return Request Submitted',
        'Your return request has been submitted to campus moderation. Once reviewed, your payment of ₹' +
          order.total_amount +
          ' will be refunded to your original UPI account.',
        [{ text: 'View Order Status', onPress: () => router.replace(`/tracking/${order.id}`) }]
      );
    } catch {
      Alert.alert('Error', 'Failed to submit return request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.orderCard}>
          <Text style={styles.cardTitle}>Item to Return</Text>
          <Text style={styles.productTitle}>{order.listing?.title}</Text>
          <Text style={styles.orderNumber}>Order #{order.order_number}</Text>
          <View style={styles.refundAmountRow}>
            <Text style={styles.refundLabel}>Eligible Refund Amount:</Text>
            <Text style={styles.refundValue}>₹{order.total_amount.toLocaleString()}</Text>
          </View>
        </Card>

        {order.status === 'return_requested' ? (
          <Card style={styles.statusCard}>
            <View style={styles.statusHeader}>
              <MaterialCommunityIcons name="clock-outline" size={24} color="#D97706" />
              <Text style={styles.statusTitle}>Return Under Review</Text>
            </View>
            <Text style={styles.statusDesc}>
              Your return request is currently being reviewed by the seller and campus moderation desk. You will be notified once a decision is made.
            </Text>
            <Badge label="RETURN_REQUESTED" variant="warning" size="md" style={{ marginTop: 10 }} />
          </Card>
        ) : order.status === 'refunded' ? (
          <Card style={styles.statusCardSuccess}>
            <View style={styles.statusHeader}>
              <MaterialCommunityIcons name="check-circle" size={24} color="#059669" />
              <Text style={[styles.statusTitle, { color: '#059669' }]}>Refund Completed</Text>
            </View>
            <Text style={styles.statusDesc}>
              The refund of ₹{order.total_amount} was approved and returned to your original UPI handle.
            </Text>
            <Badge label="REFUNDED" variant="success" size="md" style={{ marginTop: 10 }} />
          </Card>
        ) : (
          <Card style={styles.formCard}>
            <Text style={styles.formTitle}>Reason for Return</Text>
            <Text style={styles.formSubtitle}>
              Please describe the issue with the item (e.g. defect not mentioned in listing, wrong course edition, mechanical problem during physical trial).
            </Text>

            <Input
              placeholder="Explain the reason for requesting a return (minimum 15 characters)..."
              value={reason}
              onChangeText={setReason}
              multiline
              numberOfLines={4}
              style={{ minHeight: 100, textAlignVertical: 'top' }}
              error={error}
            />

            <Button
              title="Submit Return Request"
              variant="danger"
              loading={submitting}
              onPress={handleSubmitReturn}
              style={{ marginTop: 12 }}
            />
          </Card>
        )}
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
  content: {
    padding: 16,
  },
  orderCard: {
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  productTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  orderNumber: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  refundAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  refundLabel: {
    fontSize: 14,
    color: '#4B5563',
  },
  refundValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#2563EB',
  },
  formCard: {
    padding: 16,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  formSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 18,
  },
  statusCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    padding: 16,
  },
  statusCardSuccess: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    padding: 16,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#D97706',
  },
  statusDesc: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 18,
  },
});
