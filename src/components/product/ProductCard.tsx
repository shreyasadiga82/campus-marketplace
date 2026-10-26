import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { ProductListing } from '@/types/marketplace';
import { Badge } from '@/components/ui/Badge';
import { useWishlistStore } from '@/store/wishlistStore';
import { useAuthStore } from '@/store/authStore';

interface ProductCardProps {
  listing: ProductListing;
  horizontal?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ listing, horizontal = false }) => {
  const { user } = useAuthStore();
  const { isWishlisted, toggleWishlist } = useWishlistStore();
  const wishlisted = isWishlisted(listing.id);

  const handleWishlistPress = (e: any) => {
    e.stopPropagation?.();
    if (user) {
      toggleWishlist(user.id, listing.id);
    } else {
      router.push('/(auth)/login');
    }
  };

  const getConditionVariant = () => {
    switch (listing.condition) {
      case 'Brand New':
        return 'success';
      case 'Like New':
        return 'primary';
      case 'Good':
        return 'warning';
      default:
        return 'neutral';
    }
  };

  const imageUrl = listing.images?.[0] || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80';

  if (horizontal) {
    return (
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={() => router.push(`/product/${listing.id}`)}
        style={styles.hCard}>
        <Image source={{ uri: imageUrl }} style={styles.hImage} resizeMode="cover" />
        <View style={styles.hContent}>
          <View style={styles.badgeRow}>
            <Badge label={listing.condition} variant={getConditionVariant()} size="sm" />
            {listing.status === 'approved' && (
              <Badge label="Verified" variant="ai" size="sm" icon={<Feather name="check-circle" size={10} color="#7E22CE" />} />
            )}
          </View>
          <Text numberOfLines={1} style={styles.hTitle}>
            {listing.title}
          </Text>
          <Text style={styles.price}>₹{listing.price.toLocaleString()}</Text>
          <Text numberOfLines={1} style={styles.meetupText}>
            📍 {listing.meetup_location || 'Campus Meetup'}
          </Text>
        </View>
        <TouchableOpacity
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          onPress={handleWishlistPress}
          style={styles.wishlistBtn}>
          <MaterialCommunityIcons
            name={wishlisted ? 'heart' : 'heart-outline'}
            size={20}
            color={wishlisted ? '#EF4444' : '#6B7280'}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={() => router.push(`/product/${listing.id}`)}
      style={styles.card}>
      <View style={styles.imageContainer}>
        <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
        <TouchableOpacity
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          onPress={handleWishlistPress}
          style={styles.wishlistOverlay}>
          <MaterialCommunityIcons
            name={wishlisted ? 'heart' : 'heart-outline'}
            size={18}
            color={wishlisted ? '#EF4444' : '#4B5563'}
          />
        </TouchableOpacity>
        {listing.status === 'sold' && (
          <View style={styles.soldOverlay}>
            <Text style={styles.soldText}>SOLD</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.badgeRow}>
          <Badge label={listing.condition} variant={getConditionVariant()} size="sm" />
          {listing.status === 'approved' ? (
            <Badge
              label="Verified"
              variant="ai"
              size="sm"
              icon={<Feather name="shield" size={10} color="#7E22CE" />}
            />
          ) : (
            <Badge label="Review" variant="warning" size="sm" />
          )}
        </View>

        <Text numberOfLines={2} style={styles.title}>
          {listing.title}
        </Text>

        <View style={styles.priceRow}>
          <Text style={styles.price}>₹{listing.price.toLocaleString()}</Text>
          {listing.original_price && listing.original_price > listing.price && (
            <Text style={styles.originalPrice}>₹{listing.original_price.toLocaleString()}</Text>
          )}
        </View>

        <View style={styles.footerRow}>
          <Text numberOfLines={1} style={styles.location}>
            📍 {listing.meetup_location || 'Campus'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    overflow: 'hidden',
    marginBottom: 14,
    flex: 1,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  imageContainer: {
    height: 140,
    width: '100%',
    position: 'relative',
    backgroundColor: '#F3F4F6',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  wishlistOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 18,
    padding: 6,
  },
  soldOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  soldText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  content: {
    padding: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    minHeight: 36,
    lineHeight: 18,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 6,
  },
  price: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563EB',
  },
  originalPrice: {
    fontSize: 12,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  footerRow: {
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 6,
  },
  location: {
    fontSize: 11,
    color: '#6B7280',
  },
  // Horizontal layout
  hCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    padding: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  hImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  hContent: {
    flex: 1,
    marginLeft: 12,
  },
  hTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 4,
  },
  meetupText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  wishlistBtn: {
    padding: 8,
  },
});
