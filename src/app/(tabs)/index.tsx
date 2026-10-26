import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { db } from '@/services/database';
import { ProductListing, Category } from '@/types/marketplace';
import { ProductCard } from '@/components/product/ProductCard';
import { RoleSwitcherModal } from '@/components/ui/RoleSwitcherModal';
import { useAuthStore } from '@/store/authStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { Badge } from '@/components/ui/Badge';

export default function HomeScreen() {
  const { user } = useAuthStore();
  const { loadWishlist } = useWishlistStore();
  const [listings, setListings] = useState<ProductListing[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [roleModalVisible, setRoleModalVisible] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const loadData = useCallback(async () => {
    try {
      const allCategories = await db.getCategories();
      setCategories(allCategories);

      const allListings = await db.getListings();
      // Show approved listings
      setListings(allListings.filter((l) => l.status === 'approved'));

      if (user) {
        await loadWishlist(user.id);
        const notifs = await db.getNotifications(user.id);
        setUnreadCount(notifs.filter((n) => !n.is_read).length);
      }
    } catch (e) {
      console.error(e);
    }
  }, [user, loadWishlist]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const filteredListings =
    selectedCategory === 'all'
      ? listings
      : listings.filter((l) => l.category_id === selectedCategory);

  const featuredListings = listings.slice(0, 4);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.brandTitle}>Campus Marketplace</Text>
          <View style={styles.collegeRow}>
            <Feather name="map-pin" size={12} color="#2563EB" />
            <Text numberOfLines={1} style={styles.collegeName}>
              {user?.college_name || 'University Campus'}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => setRoleModalVisible(true)}
            style={styles.roleButton}>
            <Badge
              label={user?.role.toUpperCase() || 'STUDENT'}
              variant={user?.role === 'admin' ? 'danger' : user?.role === 'verifier' ? 'ai' : 'primary'}
              size="sm"
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/notifications')}
            style={styles.iconButton}>
            <MaterialCommunityIcons name="bell-outline" size={22} color="#1F2937" />
            {unreadCount > 0 && <View style={styles.badgeDot} />}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/chat')}
            style={styles.iconButton}>
            <MaterialCommunityIcons name="message-text-outline" size={22} color="#1F2937" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {/* Search Bar Button */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => router.push('/(tabs)/search')}
          style={styles.searchBar}>
          <MaterialCommunityIcons name="magnify" size={20} color="#9CA3AF" />
          <Text style={styles.searchPlaceholder}>Search textbooks, cycles, electronics...</Text>
        </TouchableOpacity>

        {/* Quick Actions (FR-03 Marketplace Modes) */}
        <View style={styles.quickActionsContainer}>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/search')}
            style={styles.quickActionItem}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#EFF6FF' }]}>
              <MaterialCommunityIcons name="shopping-outline" size={22} color="#2563EB" />
            </View>
            <Text style={styles.quickActionText}>Buy</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(tabs)/sell')}
            style={styles.quickActionItem}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#ECFDF5' }]}>
              <MaterialCommunityIcons name="tag-plus-outline" size={22} color="#059669" />
            </View>
            <Text style={styles.quickActionText}>Sell</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/wishlist')}
            style={styles.quickActionItem}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#FEF2F2' }]}>
              <MaterialCommunityIcons name="heart-outline" size={22} color="#DC2626" />
            </View>
            <Text style={styles.quickActionText}>Wishlist</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(tabs)/orders')}
            style={styles.quickActionItem}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#FAF5FF' }]}>
              <MaterialCommunityIcons name="truck-delivery-outline" size={22} color="#7E22CE" />
            </View>
            <Text style={styles.quickActionText}>Orders</Text>
          </TouchableOpacity>
        </View>

        {/* Categories Bar */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/search')}>
            <Text style={styles.seeAllText}>See all</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}>
          <TouchableOpacity
            onPress={() => setSelectedCategory('all')}
            style={[
              styles.categoryPill,
              selectedCategory === 'all' && styles.categoryPillActive,
            ]}>
            <Text
              style={[
                styles.categoryText,
                selectedCategory === 'all' && styles.categoryTextActive,
              ]}>
              All Items
            </Text>
          </TouchableOpacity>

          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={[styles.categoryPill, isSelected && styles.categoryPillActive]}>
                <Text
                  style={[styles.categoryText, isSelected && styles.categoryTextActive]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Featured Campus Picks */}
        {selectedCategory === 'all' && (
          <>
            <View style={styles.sectionHeader}>
              <View style={styles.titleWithBadge}>
                <Text style={styles.sectionTitle}>Featured on Campus</Text>
                <Badge label="AI Verified" variant="ai" size="sm" />
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.featuredScroll}>
              {featuredListings.map((item) => (
                <View key={item.id} style={styles.featuredCardWrapper}>
                  <ProductCard listing={item} />
                </View>
              ))}
            </ScrollView>
          </>
        )}

        {/* Recently Added Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {selectedCategory === 'all' ? 'Recently Listed' : 'Category Results'}
          </Text>
          <Text style={styles.countText}>{filteredListings.length} items</Text>
        </View>

        <View style={styles.gridContainer}>
          {filteredListings.map((item) => (
            <View key={item.id} style={styles.gridCol}>
              <ProductCard listing={item} />
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Role Switcher Modal */}
      <RoleSwitcherModal
        visible={roleModalVisible}
        onClose={() => setRoleModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerLeft: {
    flex: 1,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E3A8A',
    letterSpacing: -0.3,
  },
  collegeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  collegeName: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roleButton: {
    paddingVertical: 4,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    position: 'absolute',
    top: 6,
    right: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    gap: 8,
  },
  searchPlaceholder: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    marginTop: 12,
    marginHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  quickActionItem: {
    alignItems: 'center',
    gap: 6,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 20,
    marginBottom: 10,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  seeAllText: {
    fontSize: 13,
    color: '#2563EB',
    fontWeight: '600',
  },
  countText: {
    fontSize: 13,
    color: '#6B7280',
  },
  categoryScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryPillActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  featuredScroll: {
    paddingHorizontal: 12,
  },
  featuredCardWrapper: {
    width: 190,
    marginHorizontal: 4,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    paddingBottom: 24,
  },
  gridCol: {
    width: '50%',
  },
});
