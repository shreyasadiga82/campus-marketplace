import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { db } from '@/services/database';
import { ProductListing } from '@/types/marketplace';
import { useAuthStore } from '@/store/authStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

const { width } = Dimensions.get('window');

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();
  const { isWishlisted, toggleWishlist } = useWishlistStore();

  const [listing, setListing] = useState<ProductListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    if (id) {
      db.getListingById(id)
        .then((item) => {
          setListing(item);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading product details..." />
      </View>
    );
  }

  if (!listing) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFoundText}>Product listing not found.</Text>
        <Button title="Back to Marketplace" onPress={() => router.back()} style={{ marginTop: 12 }} />
      </View>
    );
  }

  const isOwnListing = user && user.id === listing.seller_id;
  const wishlisted = isWishlisted(listing.id);

  const handleToggleWishlist = () => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }
    toggleWishlist(user.id, listing.id);
  };

  const handleChatWithSeller = async () => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }
    if (isOwnListing) {
      Alert.alert('Notice', 'You are the seller of this product.');
      return;
    }

    try {
      const conv = await db.getOrCreateConversation(listing.id, listing.seller_id);
      router.push(`/chat/${conv.id}`);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not start conversation');
    }
  };

  const handleBuyNow = () => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }
    router.push(`/checkout/${listing.id}`);
  };

  const images = listing.images?.length ? listing.images : ['https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80'];

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Large Image Carousel */}
        <View style={styles.carouselContainer}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(e) => {
              const slide = Math.round(e.nativeEvent.contentOffset.x / width);
              setActiveImageIndex(slide);
            }}
            scrollEventThrottle={16}>
            {images.map((imgUri, idx) => (
              <Image key={idx} source={{ uri: imgUri }} style={styles.carouselImage} resizeMode="cover" />
            ))}
          </ScrollView>

          {/* Pagination Indicators */}
          <View style={styles.paginationRow}>
            {images.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.paginationDot,
                  activeImageIndex === idx && styles.paginationDotActive,
                ]}
              />
            ))}
          </View>

          {/* Quick Action Overlay Buttons */}
          <TouchableOpacity onPress={handleToggleWishlist} style={styles.wishlistOverlayBtn}>
            <MaterialCommunityIcons
              name={wishlisted ? 'heart' : 'heart-outline'}
              size={22}
              color={wishlisted ? '#EF4444' : '#1F2937'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push(`/report/${listing.id}`)}
            style={styles.flagOverlayBtn}>
            <MaterialCommunityIcons name="flag-outline" size={20} color="#DC2626" />
          </TouchableOpacity>
        </View>

        {/* Product Details Section */}
        <View style={styles.infoContainer}>
          {/* Badge Row */}
          <View style={styles.badgeRow}>
            <Badge label={listing.condition} variant="primary" size="md" />
            {listing.status === 'approved' && (
              <Badge
                label="AI & Campus Verified"
                variant="ai"
                size="md"
                icon={<Feather name="shield" size={12} color="#7E22CE" />}
              />
            )}
            <Badge label={listing.category?.name || 'Item'} variant="neutral" size="md" />
          </View>

          {/* Title */}
          <Text style={styles.title}>{listing.title}</Text>

          {/* Price Row */}
          <View style={styles.priceRow}>
            <Text style={styles.price}>₹{listing.price.toLocaleString()}</Text>
            {listing.original_price && listing.original_price > listing.price && (
              <>
                <Text style={styles.originalPrice}>₹{listing.original_price.toLocaleString()}</Text>
                <Badge
                  label={`${Math.round(
                    ((listing.original_price - listing.price) / listing.original_price) * 100
                  )}% OFF`}
                  variant="success"
                  size="sm"
                />
              </>
            )}
          </View>

          {/* Campus Meetup Card */}
          <Card style={styles.meetupCard}>
            <View style={styles.meetupHeader}>
              <MaterialCommunityIcons name="map-marker-radius" size={20} color="#2563EB" />
              <Text style={styles.meetupTitle}>Campus Meetup Location</Text>
            </View>
            <Text style={styles.meetupLocationName}>{listing.meetup_location || 'Central Library Main Gates'}</Text>
            {listing.meetup_notes ? (
              <Text style={styles.meetupNotes}>Note: {listing.meetup_notes}</Text>
            ) : null}
            <Text style={styles.meetupSafetyTip}>
              🛡️ Safe campus zone with security surveillance. Inspect item before confirming payment.
            </Text>
          </Card>

          {/* Description */}
          <Text style={styles.sectionHeader}>Description</Text>
          <Text style={styles.descriptionText}>{listing.description}</Text>

          {/* AI Verification Breakdown */}
          {listing.ai_verification && (
            <Card style={styles.aiResultCard}>
              <View style={styles.aiHeader}>
                <Feather name="cpu" size={18} color="#7E22CE" />
                <Text style={styles.aiTitle}>AI Valuation & Safety Check</Text>
              </View>
              <View style={styles.aiGrid}>
                <View style={styles.aiItem}>
                  <Text style={styles.aiLabel}>Suggested Price</Text>
                  <Text style={styles.aiValue}>₹{listing.ai_verification.suggested_price.toLocaleString()}</Text>
                </View>
                <View style={styles.aiItem}>
                  <Text style={styles.aiLabel}>Price Status</Text>
                  <Badge label={listing.ai_verification.price_status} variant="success" size="sm" />
                </View>
                <View style={styles.aiItem}>
                  <Text style={styles.aiLabel}>Image Quality</Text>
                  <Badge label={listing.ai_verification.image_quality} variant="success" size="sm" />
                </View>
                <View style={styles.aiItem}>
                  <Text style={styles.aiLabel}>Listing Quality</Text>
                  <Badge label={listing.ai_verification.listing_quality} variant="success" size="sm" />
                </View>
              </View>
            </Card>
          )}

          {/* Seller Profile Card */}
          <Text style={styles.sectionHeader}>Seller Information</Text>
          <Card style={styles.sellerCard}>
            <Image
              source={{
                uri:
                  listing.seller?.avatar_url ||
                  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
              }}
              style={styles.sellerAvatar}
            />
            <View style={styles.sellerInfoCol}>
              <Text style={styles.sellerName}>{listing.seller?.full_name || 'Rohan Verma'}</Text>
              <Text style={styles.sellerCollege}>
                {listing.seller?.college_name || 'IIT Delhi / Campus'}
              </Text>
              <View style={styles.sellerBadgeRow}>
                <Badge label="Verified Student" variant="success" size="sm" />
                <Text style={styles.ratingText}>⭐ 4.9 (18 sales)</Text>
              </View>
            </View>
          </Card>
        </View>
      </ScrollView>

      {/* Sticky Bottom Actions Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity onPress={handleToggleWishlist} style={styles.bottomIconBtn}>
          <MaterialCommunityIcons
            name={wishlisted ? 'heart' : 'heart-outline'}
            size={24}
            color={wishlisted ? '#EF4444' : '#4B5563'}
          />
        </TouchableOpacity>

        {isOwnListing ? (
          <View style={styles.ownListingBanner}>
            <Text style={styles.ownListingText}>You posted this listing</Text>
          </View>
        ) : (
          <>
            <Button
              title="Chat"
              variant="outline"
              icon={<MaterialCommunityIcons name="chat-outline" size={18} color="#2563EB" />}
              onPress={handleChatWithSeller}
              style={{ flex: 1 }}
            />
            <Button
              title="Buy Now (UPI)"
              icon={<MaterialCommunityIcons name="shield-check" size={18} color="#FFFFFF" />}
              onPress={handleBuyNow}
              style={{ flex: 1.5 }}
            />
          </>
        )}
      </View>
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
  notFoundText: {
    fontSize: 16,
    color: '#6B7280',
  },
  scrollContent: {
    paddingBottom: 90,
  },
  carouselContainer: {
    width: '100%',
    height: 320,
    position: 'relative',
    backgroundColor: '#E5E7EB',
  },
  carouselImage: {
    width,
    height: 320,
  },
  paginationRow: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  paginationDotActive: {
    backgroundColor: '#2563EB',
    width: 20,
  },
  wishlistOverlayBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 8,
    borderRadius: 20,
  },
  flagOverlayBtn: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 8,
    borderRadius: 20,
  },
  infoContainer: {
    padding: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 26,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginTop: 8,
    marginBottom: 16,
  },
  price: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2563EB',
  },
  originalPrice: {
    fontSize: 15,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  meetupCard: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    marginBottom: 16,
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
  meetupLocationName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E3A8A',
  },
  meetupNotes: {
    fontSize: 13,
    color: '#3B82F6',
    marginTop: 2,
  },
  meetupSafetyTip: {
    fontSize: 11,
    color: '#4B5563',
    marginTop: 6,
    lineHeight: 16,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginTop: 8,
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 22,
    marginBottom: 16,
  },
  aiResultCard: {
    backgroundColor: '#FAF5FF',
    borderColor: '#E9D5FF',
    marginBottom: 16,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  aiTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B21A8',
  },
  aiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  aiItem: {
    width: '46%',
  },
  aiLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 2,
  },
  aiValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  sellerAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#E5E7EB',
  },
  sellerInfoCol: {
    flex: 1,
  },
  sellerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  sellerCollege: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  sellerBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  ratingText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bottomIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownListingBanner: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  ownListingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
});
