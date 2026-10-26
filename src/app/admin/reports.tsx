import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { db } from '@/services/database';
import { FlagReport } from '@/types/marketplace';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function AdminReportsScreen() {
  const [reports, setReports] = useState<FlagReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadReports = useCallback(async () => {
    try {
      const data = await db.getReports();
      setReports(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  };

  const handleUpdateStatus = async (
    reportId: string,
    status: 'open' | 'under_review' | 'resolved' | 'dismissed'
  ) => {
    try {
      await db.updateReportStatus(reportId, status, `Updated by admin to ${status}`);
      Alert.alert('Status Updated', `Report is now ${status.toUpperCase()}.`);
      await loadReports();
    } catch {
      Alert.alert('Error', 'Failed to update report');
    }
  };

  const handleRemoveListing = async (listingId: string, reportId: string) => {
    Alert.alert(
      'Remove Inappropriate Listing',
      'This will delete the listing from the campus marketplace and resolve the report.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove Listing',
          style: 'destructive',
          onPress: async () => {
            await db.deleteListing(listingId);
            await db.updateReportStatus(reportId, 'resolved', 'Listing permanently removed for violation.');
            await loadReports();
            Alert.alert('Listing Removed', 'The item was deleted from the marketplace.');
          },
        },
      ]
    );
  };

  const handleSuspendSeller = async (sellerId?: string) => {
    if (!sellerId) return;
    Alert.alert(
      'Suspend User Account',
      'Are you sure you want to suspend this student account from trading on the platform?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Suspend User',
          style: 'destructive',
          onPress: async () => {
            await db.toggleUserSuspension(sellerId);
            Alert.alert('Account Suspended', 'User has been suspended.');
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading moderation queue..." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {reports.length === 0 ? (
          <EmptyState
            iconName="check-decagram-outline"
            title="No flagged reports"
            description="The campus marketplace is clean and compliant."
          />
        ) : (
          reports.map((rep) => {
            const isResolved = rep.status === 'resolved' || rep.status === 'dismissed';

            return (
              <Card key={rep.id} style={styles.reportCard}>
                <View style={styles.reportHeader}>
                  <Badge
                    label={rep.reason}
                    variant={rep.reason === 'Scam' || rep.reason === 'Fake product' ? 'danger' : 'warning'}
                    size="sm"
                  />
                  <Badge
                    label={rep.status.toUpperCase()}
                    variant={isResolved ? 'neutral' : 'primary'}
                    size="sm"
                  />
                </View>

                <Text style={styles.listingTitle}>
                  Listing: {rep.listing?.title || 'Unknown Product'}
                </Text>

                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>
                    Reported by: <Text style={{ fontWeight: '600' }}>{rep.reporter_name || 'Student'}</Text>
                  </Text>
                  <Text style={styles.metaText}>
                    Date: {new Date(rep.created_at).toLocaleDateString()}
                  </Text>
                </View>

                {rep.details ? (
                  <View style={styles.detailsBox}>
                    <Text style={styles.detailsLabel}>Details reported by student:</Text>
                    <Text style={styles.detailsText}>{rep.details}</Text>
                  </View>
                ) : null}

                {rep.admin_notes ? (
                  <View style={styles.adminNoteBox}>
                    <Text style={styles.adminNoteText}>Admin Note: {rep.admin_notes}</Text>
                  </View>
                ) : null}

                {/* Actions */}
                <View style={styles.actionsRow}>
                  {rep.listing && (
                    <TouchableOpacity
                      onPress={() => router.push(`/product/${rep.listing_id}`)}
                      style={styles.viewListingBtn}>
                      <Text style={styles.viewListingText}>Inspect Listing</Text>
                    </TouchableOpacity>
                  )}

                  {!isResolved && (
                    <>
                      <TouchableOpacity
                        onPress={() => handleRemoveListing(rep.listing_id, rep.id)}
                        style={styles.removeBtn}>
                        <Text style={styles.removeBtnText}>Remove Item</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => handleSuspendSeller(rep.listing?.seller_id)}
                        style={styles.suspendBtn}>
                        <Text style={styles.suspendBtnText}>Suspend User</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => handleUpdateStatus(rep.id, 'dismissed')}
                        style={styles.dismissBtn}>
                        <Text style={styles.dismissBtnText}>Dismiss</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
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
  content: {
    padding: 16,
  },
  reportCard: {
    marginBottom: 16,
    padding: 14,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  listingTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 8,
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  detailsBox: {
    backgroundColor: '#FEF2F2',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginVertical: 8,
  },
  detailsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#991B1B',
    marginBottom: 2,
  },
  detailsText: {
    fontSize: 13,
    color: '#7F1D1D',
  },
  adminNoteBox: {
    backgroundColor: '#F3F4F6',
    padding: 8,
    borderRadius: 6,
    marginBottom: 8,
  },
  adminNoteText: {
    fontSize: 12,
    color: '#4B5563',
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
  viewListingBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#EFF6FF',
    borderRadius: 6,
  },
  viewListingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },
  removeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#FEF2F2',
    borderRadius: 6,
  },
  removeBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC2626',
  },
  suspendBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#374151',
    borderRadius: 6,
  },
  suspendBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  dismissBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
  },
  dismissBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
});
