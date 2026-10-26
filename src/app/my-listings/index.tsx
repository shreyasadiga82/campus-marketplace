import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { db } from '@/services/database';
import { ProductListing, ListingStatus } from '@/types/marketplace';
import { useAuthStore } from '@/store/authStore';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function MyListingsScreen() {
  const { user } = useAuthStore();
  const [listings, setListings] = useState<ProductListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadMyListings = useCallback(async () => {
    try {
      const all = await db.getListings();
      const my = all.filter((l) => l.seller_id === user?.id);
      setListings(my);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadMyListings();
  }, [loadMyListings]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMyListings();
    setRefreshing(false);
  };

  const handleMarkSold = async (listingId: string) => {
    try {
      await db.markListingSold(listingId);
      await loadMyListings();
      Alert.alert('Success', 'Listing marked as SOLD.');
    } catch {
      Alert.alert('Error', 'Failed to update listing.');
    }
  };

  const handleDelete = async (listingId: string) => {
    Alert.alert('Delete Listing', 'Are you sure you want to remove this listing?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await db.deleteListing(listingId);
          await loadMyListings();
        },
      },
    ]);
  };

  const getStatusBadge = (status: ListingStatus) => {
    switch (status) {
      case 'approved':
        return <Badge label="ACTIVE / APPROVED" variant="success" size="sm" />;
      case 'pending_verification':
        return <Badge label="PENDING VERIFICATION" variant="warning" size="sm" />;
      case 'sold':
        return <Badge label="SOLD" variant="neutral" size="sm" />;
      case 'rejected':
        return <Badge label="REJECTED" variant="danger" size="sm" />;
      default:
        return <Badge label={status.toUpperCase()} variant="neutral" size="sm" />;
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading your listings..." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.statsText}>{listings.length} items posted</Text>
        <Button
          title="+ Add Listing"
          size="sm"
          onPress={() => router.push('/(tabs)/sell')}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {listings.length === 0 ? (
          <EmptyState
            iconName="tag-plus-outline"
            title="You have no active listings"
            description="Sell your old books, gadgets, or bicycle easily within the college community."
            actionTitle="Post a Listing"
            onAction={() => router.push('/(tabs)/sell')}
          />
        ) : (
          listings.map((item) => {
            const imageUrl =
              item.images?.[0] ||
              'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80';

            return (
              <Card key={item.id} style={styles.listingCard}>
                <View style={styles.cardHeader}>
                  {getStatusBadge(item.status)}
                  <Text style={styles.date}>
                    {new Date(item.created_at).toLocaleDateString()}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => router.push(`/product/${item.id}`)}
                  style={styles.itemRow}>
                  <Image source={{ uri: imageUrl }} style={styles.itemImage} />
                  <View style={styles.itemDetails}>
                    <Text numberOfLines={2} style={styles.itemTitle}>
                      {item.title}
                    </Text>
                    <Text style={styles.itemPrice}>₹{item.price.toLocaleString()}</Text>
                    <Text style={styles.views}>👁️ {item.view_count || 0} student views</Text>
                  </View>
                </TouchableOpacity>

                {item.verification_remarks ? (
                  <View style={styles.remarksBox}>
                    <Text style={styles.remarksText}>
                      Verifier Note: {item.verification_remarks}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.cardActions}>
                  {item.status !== 'sold' && (
                    <TouchableOpacity
                      onPress={() => handleMarkSold(item.id)}
                      style={styles.markSoldBtn}>
                      <MaterialCommunityIcons name="check" size={16} color="#059669" />
                      <Text style={styles.markSoldText}>Mark as Sold</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    onPress={() => handleDelete(item.id)}
                    style={styles.deleteBtn}>
                    <MaterialCommunityIcons name="trash-can-outline" size={16} color="#DC2626" />
                    <Text style={styles.deleteText}>Delete</Text>
                  </TouchableOpacity>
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  statsText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  content: {
    padding: 16,
  },
  listingCard: {
    marginBottom: 14,
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  date: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  itemRow: {
    flexDirection: 'row',
    gap: 12,
  },
  itemImage: {
    width: 68,
    height: 68,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  itemDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  itemPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 2,
  },
  views: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  remarksBox: {
    backgroundColor: '#FFFBEB',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  remarksText: {
    fontSize: 11,
    color: '#B45309',
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
  markSoldBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    backgroundColor: '#ECFDF5',
  },
  markSoldText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  deleteText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC2626',
  },
});
