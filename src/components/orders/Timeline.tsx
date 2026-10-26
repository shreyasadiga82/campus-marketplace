import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TrackingEvent, OrderStatus } from '@/types/marketplace';

interface TimelineProps {
  currentStatus: OrderStatus;
  events?: TrackingEvent[];
}

interface Step {
  key: OrderStatus;
  title: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}

const ORDER_STEPS: Step[] = [
  { key: 'pending_payment', title: 'Order Placed', icon: 'cart-outline' },
  { key: 'payment_success', title: 'Payment Confirmed', icon: 'shield-check-outline' },
  { key: 'confirmed', title: 'Seller Confirmed', icon: 'account-check-outline' },
  { key: 'ready_for_meetup', title: 'Campus Meetup Scheduled', icon: 'map-marker-radius-outline' },
  { key: 'completed', title: 'Exchange Completed', icon: 'check-circle-outline' },
];

export const Timeline: React.FC<TimelineProps> = ({ currentStatus, events = [] }) => {
  const getStepIndex = (status: OrderStatus) => {
    switch (status) {
      case 'pending_payment':
        return 0;
      case 'payment_success':
        return 1;
      case 'confirmed':
        return 2;
      case 'ready_for_meetup':
        return 3;
      case 'completed':
        return 4;
      case 'return_requested':
        return 3;
      case 'refunded':
        return 4;
      default:
        return 1;
    }
  };

  const currentIndex = getStepIndex(currentStatus);

  return (
    <View style={styles.container}>
      {ORDER_STEPS.map((step, idx) => {
        const isCompleted = idx <= currentIndex;
        const isCurrent = idx === currentIndex;
        const matchingEvent = events.find((e) => e.status === step.key);

        return (
          <View key={step.key} style={styles.stepRow}>
            <View style={styles.indicatorCol}>
              <View
                style={[
                  styles.circle,
                  isCompleted ? styles.circleCompleted : styles.circlePending,
                  isCurrent && styles.circleCurrent,
                ]}>
                <MaterialCommunityIcons
                  name={isCompleted ? 'check' : step.icon}
                  size={16}
                  color={isCompleted ? '#FFFFFF' : '#9CA3AF'}
                />
              </View>
              {idx < ORDER_STEPS.length - 1 && (
                <View
                  style={[
                    styles.line,
                    idx < currentIndex ? styles.lineCompleted : styles.linePending,
                  ]}
                />
              )}
            </View>

            <View style={styles.textCol}>
              <Text
                style={[
                  styles.stepTitle,
                  isCurrent && styles.stepTitleCurrent,
                  !isCompleted && styles.stepTitlePending,
                ]}>
                {step.title}
              </Text>
              {matchingEvent ? (
                <Text style={styles.stepDesc}>{matchingEvent.description}</Text>
              ) : (
                isCurrent && (
                  <Text style={styles.stepDescActive}>In progress</Text>
                )
              )}
              {matchingEvent?.created_at && (
                <Text style={styles.timestamp}>
                  {new Date(matchingEvent.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  stepRow: {
    flexDirection: 'row',
    minHeight: 56,
  },
  indicatorCol: {
    alignItems: 'center',
    width: 36,
  },
  circle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  circleCompleted: {
    backgroundColor: '#2563EB',
  },
  circleCurrent: {
    backgroundColor: '#2563EB',
    borderWidth: 3,
    borderColor: '#BFDBFE',
  },
  circlePending: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  line: {
    width: 2,
    flex: 1,
    marginVertical: 2,
  },
  lineCompleted: {
    backgroundColor: '#2563EB',
  },
  linePending: {
    backgroundColor: '#E5E7EB',
  },
  textCol: {
    flex: 1,
    paddingLeft: 10,
    paddingBottom: 16,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  stepTitleCurrent: {
    color: '#2563EB',
    fontWeight: '700',
  },
  stepTitlePending: {
    color: '#9CA3AF',
  },
  stepDesc: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  stepDescActive: {
    fontSize: 12,
    color: '#2563EB',
    marginTop: 2,
    fontWeight: '500',
  },
  timestamp: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },
});
