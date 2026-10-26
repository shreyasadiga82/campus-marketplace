import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { db } from '@/services/database';
import { ProductListing, Category, ProductCondition } from '@/types/marketplace';
import { ProductCard } from '@/components/product/ProductCard';
import { EmptyState } from '@/components/ui/EmptyState';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCondition, setSelectedCondition] = useState<ProductCondition | 'all'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price_low' | 'price_high'>('newest');
  const [listings, setListings] = useState<ProductListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    try {
      const results = await db.getListings({
        query,
        category_id: selectedCategory,
        condition: selectedCondition,
        sort_by: sortBy,
      });
      // Public marketplace only shows approved listings
      setListings(results.filter((l) => l.status === 'approved'));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [query, selectedCategory, selectedCondition, sortBy]);

  useEffect(() => {
    db.getCategories().then(setCategories);
  }, []);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const clearAllFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedCondition('all');
    setSortBy('newest');
  };

  const conditions: (ProductCondition | 'all')[] = ['all', 'Brand New', 'Like New', 'Good', 'Fair'];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Search Header */}
      <View style={styles.searchHeader}>
        <View style={styles.searchInputWrapper}>
          <MaterialCommunityIcons name="magnify" size={20} color="#6B7280" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search products, books, gear..."
            placeholderTextColor="#9CA3AF"
            style={styles.input}
            returnKeyType="search"
          />
          {query !== '' && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <MaterialCommunityIcons name="close-circle" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          onPress={() => setShowFilters(!showFilters)}
          style={[styles.filterToggleBtn, showFilters && styles.filterToggleActive]}>
          <MaterialCommunityIcons
            name="tune-vertical"
            size={20}
            color={showFilters ? '#FFFFFF' : '#374151'}
          />
        </TouchableOpacity>
      </View>

      {/* Expandable Filter Sheet */}
      {showFilters && (
        <View style={styles.filterDrawer}>
          <Text style={styles.filterSectionTitle}>Condition</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rowScroll}>
            {conditions.map((cond) => (
              <TouchableOpacity
                key={cond}
                onPress={() => setSelectedCondition(cond)}
                style={[
                  styles.filterPill,
                  selectedCondition === cond && styles.filterPillActive,
                ]}>
                <Text
                  style={[
                    styles.filterPillText,
                    selectedCondition === cond && styles.filterPillTextActive,
                  ]}>
                  {cond === 'all' ? 'Any Condition' : cond}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.filterSectionTitle}>Sort By</Text>
          <View style={styles.sortRow}>
            <TouchableOpacity
              onPress={() => setSortBy('newest')}
              style={[styles.sortBtn, sortBy === 'newest' && styles.sortBtnActive]}>
              <Text style={[styles.sortText, sortBy === 'newest' && styles.sortTextActive]}>
                Newest
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSortBy('price_low')}
              style={[styles.sortBtn, sortBy === 'price_low' && styles.sortBtnActive]}>
              <Text style={[styles.sortText, sortBy === 'price_low' && styles.sortTextActive]}>
                Price: Low to High
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSortBy('price_high')}
              style={[styles.sortBtn, sortBy === 'price_high' && styles.sortBtnActive]}>
              <Text style={[styles.sortText, sortBy === 'price_high' && styles.sortTextActive]}>
                Price: High to Low
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Categories Horizontal Scroll */}
      <View style={styles.categoryBarContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}>
          <TouchableOpacity
            onPress={() => setSelectedCategory('all')}
            style={[
              styles.catChip,
              selectedCategory === 'all' && styles.catChipActive,
            ]}>
            <Text
              style={[
                styles.catChipText,
                selectedCategory === 'all' && styles.catChipTextActive,
              ]}>
              All Categories
            </Text>
          </TouchableOpacity>
          {categories.map((c) => (
            <TouchableOpacity
              key={c.id}
              onPress={() => setSelectedCategory(c.id)}
              style={[styles.catChip, selectedCategory === c.id && styles.catChipActive]}>
              <Text
                style={[
                  styles.catChipText,
                  selectedCategory === c.id && styles.catChipTextActive,
                ]}>
                {c.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Results Section */}
      <View style={styles.metaRow}>
        <Text style={styles.resultsCount}>
          {listings.length} item{listings.length === 1 ? '' : 's'} found
        </Text>
        {(query !== '' || selectedCategory !== 'all' || selectedCondition !== 'all') && (
          <TouchableOpacity onPress={clearAllFilters}>
            <Text style={styles.resetText}>Clear filters</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : listings.length === 0 ? (
        <EmptyState
          iconName="magnify-remove-outline"
          title="No listings matched"
          description="Try broadening your search keyword or clearing selected category filters."
          actionTitle="Reset All Filters"
          onAction={clearAllFilters}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.resultsGrid}>
          <View style={styles.gridContainer}>
            {listings.map((item) => (
              <View key={item.id} style={styles.gridCol}>
                <ProductCard listing={item} />
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 42,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  filterToggleBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterToggleActive: {
    backgroundColor: '#2563EB',
  },
  filterDrawer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
    marginTop: 10,
    marginBottom: 6,
  },
  rowScroll: {
    flexDirection: 'row',
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    marginRight: 6,
  },
  filterPillActive: {
    backgroundColor: '#2563EB',
  },
  filterPillText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  sortRow: {
    flexDirection: 'row',
    gap: 6,
  },
  sortBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  sortBtnActive: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#2563EB',
  },
  sortText: {
    fontSize: 12,
    color: '#4B5563',
  },
  sortTextActive: {
    color: '#2563EB',
    fontWeight: '600',
  },
  categoryBarContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  categoryScroll: {
    paddingHorizontal: 16,
    gap: 6,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  catChipActive: {
    backgroundColor: '#2563EB',
  },
  catChipText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
  },
  catChipTextActive: {
    color: '#FFFFFF',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  resultsCount: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  resetText: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsGrid: {
    paddingBottom: 24,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
  },
  gridCol: {
    width: '50%',
  },
});
