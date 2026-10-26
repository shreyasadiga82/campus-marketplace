import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { db } from '@/services/database';
import { Card } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function AdminDashboardScreen() {
  const [stats, setStats] = useState<{
    totalUsers: number;
    activeListings: number;
    pendingVerifications: number;
    reportedListings: number;
    totalOrders: number;
    totalRevenue: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = async () => {
    try {
      const data = await db.getAdminStats();
      setStats(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading platform analytics..." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {/* Stat Cards Grid */}
        <Text style={styles.sectionHeader}>Platform Overview</Text>
        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#EFF6FF' }]}>
              <MaterialCommunityIcons name="account-group" size={24} color="#2563EB" />
            </View>
            <Text style={styles.statNumber}>{stats?.totalUsers || 0}</Text>
            <Text style={styles.statLabel}>Total Students</Text>
          </Card>

          <Card style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#ECFDF5' }]}>
              <MaterialCommunityIcons name="tag-multiple" size={24} color="#059669" />
            </View>
            <Text style={styles.statNumber}>{stats?.activeListings || 0}</Text>
            <Text style={styles.statLabel}>Active Listings</Text>
          </Card>

          <Card style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#FAF5FF' }]}>
              <MaterialCommunityIcons name="shield-search" size={24} color="#7E22CE" />
            </View>
            <Text style={[styles.statNumber, { color: '#7E22CE' }]}>
              {stats?.pendingVerifications || 0}
            </Text>
            <Text style={styles.statLabel}>Pending Reviews</Text>
          </Card>

          <Card style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#FEF2F2' }]}>
              <MaterialCommunityIcons name="alert-octagon" size={24} color="#DC2626" />
            </View>
            <Text style={[styles.statNumber, { color: '#DC2626' }]}>
              {stats?.reportedListings || 0}
            </Text>
            <Text style={styles.statLabel}>Active Reports</Text>
          </Card>
        </View>

        {/* Revenue & Volume Summary */}
        <Card style={styles.revenueCard}>
          <Text style={styles.revenueTitle}>Campus Escrow Volume</Text>
          <Text style={styles.revenueAmount}>₹{(stats?.totalRevenue || 0).toLocaleString()}</Text>
          <Text style={styles.revenueSub}>
            Across {stats?.totalOrders || 0} completed & in-transit student transactions
          </Text>
        </Card>

        {/* Admin Navigation Hub */}
        <Text style={styles.sectionHeader}>Admin Modules</Text>

        <TouchableOpacity
          onPress={() => router.push('/admin/verifications')}
          style={styles.adminActionCard}>
          <View style={[styles.moduleIcon, { backgroundColor: '#FAF5FF' }]}>
            <MaterialCommunityIcons name="shield-check" size={24} color="#7E22CE" />
          </View>
          <View style={styles.moduleTextCol}>
            <Text style={styles.moduleTitle}>Human Verification Queue</Text>
            <Text style={styles.moduleDesc}>Inspect listings, AI suggestions, and approve items</Text>
          </View>
          <Feather name="chevron-right" size={20} color="#9CA3AF" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push('/admin/reports')}
          style={styles.adminActionCard}>
          <View style={[styles.moduleIcon, { backgroundColor: '#FEF2F2' }]}>
            <MaterialCommunityIcons name="flag" size={24} color="#DC2626" />
          </View>
          <View style={styles.moduleTextCol}>
            <Text style={styles.moduleTitle}>Moderation & Flagged Reports</Text>
            <Text style={styles.moduleDesc}>Resolve fraud, scams, or remove policy violations</Text>
          </View>
          <Feather name="chevron-right" size={20} color="#9CA3AF" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push('/admin/users')}
          style={styles.adminActionCard}>
          <View style={[styles.moduleIcon, { backgroundColor: '#EFF6FF' }]}>
            <MaterialCommunityIcons name="account-cog" size={24} color="#2563EB" />
          </View>
          <View style={styles.moduleTextCol}>
            <Text style={styles.moduleTitle}>User Account Management</Text>
            <Text style={styles.moduleDesc}>View student profiles and toggle account suspension</Text>
          </View>
          <Feather name="chevron-right" size={20} color="#9CA3AF" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push('/admin/categories')}
          style={styles.adminActionCard}>
          <View style={[styles.moduleIcon, { backgroundColor: '#ECFDF5' }]}>
            <MaterialCommunityIcons name="shape-plus" size={24} color="#059669" />
          </View>
          <View style={styles.moduleTextCol}>
            <Text style={styles.moduleTitle}>Marketplace Categories</Text>
            <Text style={styles.moduleDesc}>Add or reorder product categories</Text>
          </View>
          <Feather name="chevron-right" size={20} color="#9CA3AF" />
        </TouchableOpacity>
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
    paddingBottom: 40,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    marginTop: 6,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    width: '48%',
    alignItems: 'center',
    padding: 16,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
    fontWeight: '500',
  },
  revenueCard: {
    backgroundColor: '#1E3A8A',
    padding: 20,
    marginBottom: 20,
  },
  revenueTitle: {
    fontSize: 13,
    color: '#BFDBFE',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  revenueAmount: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 6,
  },
  revenueSub: {
    fontSize: 12,
    color: '#93C5FD',
    marginTop: 4,
  },
  adminActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
  },
  moduleIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  moduleTextCol: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  moduleDesc: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
});
