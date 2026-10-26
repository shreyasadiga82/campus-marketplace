import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  Alert,
  TextInput,
  RefreshControl,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { db } from '@/services/database';
import { VerificationRequest } from '@/types/marketplace';
import { useAuthStore } from '@/store/authStore';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function VerificationsQueueScreen() {
  const { user: _user } = useAuthStore();
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [remarks, setRemarks] = useState<{ [key: string]: string }>({});

  const loadRequests = useCallback(async () => {
    try {
      const all = await db.getVerificationRequests();
      setRequests(all);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRequests();
    setRefreshing(false);
  };

  const handleDecision = async (
    requestId: string,
    decision: 'approved' | 'rejected'
  ) => {
    const userRemark = remarks[requestId] || (decision === 'approved' ? 'Verified and approved for campus trade.' : 'Product images or details require improvement.');

    try {
      await db.reviewVerification(requestId, decision, userRemark);
      Alert.alert(
        decision === 'approved' ? 'Listing Approved' : 'Listing Rejected',
        `Listing has been marked ${decision.toUpperCase()}. Notification dispatched to seller.`
      );
      await loadRequests();
    } catch {
      Alert.alert('Error', 'Failed to update verification status.');
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading verification requests..." />
      </View>
    );
  }

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  return (
    <View style={styles.container}>
      <View style={styles.topInfo}>
        <Feather name="shield" size={18} color="#7E22CE" />
        <Text style={styles.topInfoText}>
          {pendingRequests.length} listing{pendingRequests.length === 1 ? '' : 's'} awaiting human review
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {requests.length === 0 ? (
          <EmptyState
            iconName="shield-check-outline"
            title="Verification queue is clean"
            description="All student listings have been inspected and verified."
          />
        ) : (
          requests.map((req) => {
            const listing = req.listing;
            const images = listing?.images || [];
            const ai = listing?.ai_verification;

            return (
              <Card key={req.id} style={styles.requestCard}>
                <View style={styles.reqHeader}>
                  <Badge
                    label={req.status.toUpperCase()}
                    variant={req.status === 'approved' ? 'success' : req.status === 'rejected' ? 'danger' : 'warning'}
                    size="sm"
                  />
                  <Text style={styles.date}>
                    {new Date(req.created_at).toLocaleDateString()}
                  </Text>
                </View>

                {listing && (
                  <>
                    <Text style={styles.title}>{listing.title}</Text>
                    <Text style={styles.price}>
                      ₹{listing.price.toLocaleString()}{' '}
                      <Text style={styles.conditionText}>({listing.condition})</Text>
                    </Text>

                    {/* Image Preview Carousel */}
                    <Text style={styles.subHeader}>Uploaded Images ({images.length}):</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imgRow}>
                      {images.map((img, idx) => (
                        <Image key={idx} source={{ uri: img }} style={styles.imgThumb} />
                      ))}
                    </ScrollView>

                    <Text style={styles.subHeader}>Description:</Text>
                    <Text style={styles.descText}>{listing.description}</Text>

                    {/* AI Assessment Summary */}
                    {ai && (
                      <View style={styles.aiBox}>
                        <View style={styles.aiTitleRow}>
                          <Feather name="cpu" size={14} color="#7E22CE" />
                          <Text style={styles.aiTitle}>AI Valuation & Inspection</Text>
                        </View>
                        <Text style={styles.aiDetail}>• AI Suggested: ₹{ai.suggested_price} ({ai.price_status})</Text>
                        <Text style={styles.aiDetail}>• Image Quality: {ai.image_quality}</Text>
                        <Text style={styles.aiDetail}>• Content Flags: {ai.suspicious_flag ? '⚠️ Suspicious' : 'Clean'}</Text>
                      </View>
                    )}

                    {/* Review Form (if pending) */}
                    {req.status === 'pending' ? (
                      <View style={styles.actionCol}>
                        <TextInput
                          placeholder="Add verification remarks or reason for rejection..."
                          placeholderTextColor="#9CA3AF"
                          value={remarks[req.id] || ''}
                          onChangeText={(txt) => setRemarks({ ...remarks, [req.id]: txt })}
                          style={styles.remarksInput}
                        />

                        <View style={styles.btnRow}>
                          <Button
                            title="Reject"
                            variant="danger"
                            size="sm"
                            onPress={() => handleDecision(req.id, 'rejected')}
                            style={{ flex: 1 }}
                          />
                          <Button
                            title="Approve for Public"
                            variant="primary"
                            size="sm"
                            onPress={() => handleDecision(req.id, 'approved')}
                            style={{ flex: 1.5 }}
                          />
                        </View>
                      </View>
                    ) : (
                      <View style={styles.reviewedBox}>
                        <Text style={styles.reviewedText}>
                          Reviewed by {req.verifier_name || 'Verifier'}: {req.remarks || 'No remarks'}
                        </Text>
                      </View>
                    )}
                  </>
                )}
              </Card>
            );
          })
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
  topInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FAF5FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E9D5FF',
  },
  topInfoText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B21A8',
  },
  content: {
    padding: 16,
  },
  requestCard: {
    marginBottom: 16,
    padding: 14,
  },
  reqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  date: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  price: {
    fontSize: 17,
    fontWeight: '800',
    color: '#2563EB',
    marginTop: 2,
    marginBottom: 8,
  },
  conditionText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#4B5563',
  },
  subHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    marginTop: 8,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  imgRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  imgThumb: {
    width: 90,
    height: 90,
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: '#E5E7EB',
  },
  descText: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 18,
    marginBottom: 8,
  },
  aiBox: {
    backgroundColor: '#FAF5FF',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E9D5FF',
    marginTop: 8,
    marginBottom: 12,
  },
  aiTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  aiTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B21A8',
  },
  aiDetail: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 16,
  },
  actionCol: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
    gap: 8,
  },
  remarksInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    backgroundColor: '#FFFFFF',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  reviewedBox: {
    backgroundColor: '#F3F4F6',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  reviewedText: {
    fontSize: 12,
    color: '#4B5563',
  },
});
