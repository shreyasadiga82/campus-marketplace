import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { db } from '@/services/database';
import { ProductListing, ReportReason } from '@/types/marketplace';
import { useAuthStore } from '@/store/authStore';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

const REPORT_REASONS: ReportReason[] = [
  'Fake product',
  'Incorrect information',
  'Inappropriate content',
  'Scam',
  'Duplicate listing',
  'Other',
];

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();
  const [listing, setListing] = useState<ProductListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedReason, setSelectedReason] = useState<ReportReason>('Fake product');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      db.getListingById(id)
        .then((l) => {
          setListing(l);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading..." />
      </View>
    );
  }

  const handleSubmit = async () => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }

    if (details.trim().length < 10) {
      setError('Please provide at least 10 characters explaining why this listing should be reviewed.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      await db.createReport({
        listing_id: id!,
        listing: listing || undefined,
        reporter_id: user.id,
        reporter_name: user.full_name,
        reason: selectedReason,
        details,
      });

      Alert.alert(
        'Report Submitted',
        'Thank you for keeping our campus safe. Moderators have received your report and will take action.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch {
      Alert.alert('Error', 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Report Listing</Text>
        <Text style={styles.subtitle}>
          Help campus moderators detect counterfeit products, misleading information, and policy violations.
        </Text>

        {listing && (
          <View style={styles.listingSummary}>
            <Text numberOfLines={1} style={styles.listingTitle}>
              Item: {listing.title}
            </Text>
            <Text style={styles.listingSeller}>Seller: {listing.seller?.full_name}</Text>
          </View>
        )}

        <Text style={styles.sectionHeader}>Select Reason for Report</Text>
        <View style={styles.reasonsList}>
          {REPORT_REASONS.map((r) => {
            const isSelected = selectedReason === r;
            return (
              <TouchableOpacity
                key={r}
                onPress={() => setSelectedReason(r)}
                style={[styles.reasonOption, isSelected && styles.reasonOptionActive]}>
                <View style={styles.radio}>
                  {isSelected && <View style={styles.radioInner} />}
                </View>
                <Text style={[styles.reasonText, isSelected && styles.reasonTextActive]}>
                  {r}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Input
          label="Additional Details (Minimum 10 chars) *"
          placeholder="Please explain why this product is suspicious or inappropriate..."
          value={details}
          onChangeText={setDetails}
          multiline
          numberOfLines={4}
          style={{ minHeight: 90, textAlignVertical: 'top' }}
          error={error}
        />

        <Button
          title="Submit Report to Moderators"
          variant="danger"
          loading={submitting}
          onPress={handleSubmit}
          style={{ marginTop: 12 }}
        />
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
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 18,
  },
  listingSummary: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  listingTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  listingSeller: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 10,
  },
  reasonsList: {
    gap: 8,
    marginBottom: 16,
  },
  reasonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    gap: 10,
  },
  reasonOptionActive: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#DC2626',
  },
  reasonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  reasonTextActive: {
    color: '#B91C1C',
    fontWeight: '700',
  },
});
