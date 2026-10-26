import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { db } from '@/services/database';
import { ProductListing } from '@/types/marketplace';
import { useAuthStore } from '@/store/authStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function WishlistScreen() {
  const { user } = useAuthStore();
  const { wishlistIds, toggleWishlist } = useWishlistStore();
  const [items, setItems] = useState<ProductListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      db.getWishlist(user.id)
        .then((list) => {
          setItems(list);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user, wishlistIds]);

  const handleRemove = async (listingId: string) => {
    if (!user) return;
    await toggleWishlist(user.id, listingId);
    setItems((prev) => prev.filter((i) => i.id !== listingId));
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading your wishlist..." />
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState
          iconName="heart-outline"
          title="Your wishlist is empty"
          description="Save books, gadgets, or campus cycles you want to keep an eye on."
          actionTitle="Explore Marketplace"
          onAction={() => router.push('/(tabs)/search')}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {items.map((listing) => {
          const imageUrl =
            listing.images?.[0] ||
            'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80';

          return (
            <TouchableOpacity
              key={listing.id}
              activeOpacity={0.88}
              onPress={() => router.push(`/product/${listing.id}`)}>
              <Card style={styles.wishCard}>
                <Image source={{ uri: imageUrl }} style={styles.productImg} />
                <View style={styles.detailsCol}>
                  <Badge label={listing.condition} variant="primary" size="sm" />
                  <Text numberOfLines={2} style={styles.title}>
                    {listing.title}
                  </Text>
                  <Text style={styles.price}>₹{listing.price.toLocaleString()}</Text>
                  <Text numberOfLines={1} style={styles.location}>
                    📍 {listing.meetup_location || 'Campus'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation?.();
                    handleRemove(listing.id);
                  }}
                  style={styles.deleteBtn}>
                  <MaterialCommunityIcons name="heart-broken" size={20} color="#DC2626" />
                </TouchableOpacity>
              </Card>
            </TouchableOpacity>
          );
        })}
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
    gap: 12,
  },
  wishCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  productImg: {
    width: 76,
    height: 76,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  detailsCol: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 4,
  },
  price: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 2,
  },
  location: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  deleteBtn: {
    padding: 8,
  },
});
