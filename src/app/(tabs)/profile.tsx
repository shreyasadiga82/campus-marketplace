import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { RoleSwitcherModal } from '@/components/ui/RoleSwitcherModal';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function ProfileScreen() {
  const { user, logout, updateProfile } = useAuthStore();
  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Edit fields
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [collegeName, setCollegeName] = useState(user?.college_name || '');
  const [studentId, setStudentId] = useState(user?.student_id || '');

  const handleSaveProfile = async () => {
    try {
      await updateProfile({
        full_name: fullName,
        phone,
        college_name: collegeName,
        student_id: studentId,
      });
      setIsEditing(false);
      Alert.alert('Profile Updated', 'Your campus profile details have been saved.');
    } catch {
      Alert.alert('Error', 'Failed to update profile.');
    }
  };

  const handleLogout = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out from Campus Marketplace?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const avatar =
    user?.avatar_url ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Student Profile</Text>
        <TouchableOpacity
          onPress={() => setRoleModalVisible(true)}
          style={styles.switchRoleBadge}>
          <Text style={styles.switchRoleText}>Switch Role ▾</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Profile Card */}
        <Card style={styles.userCard}>
          <View style={styles.userInfoRow}>
            <Image source={{ uri: avatar }} style={styles.avatar} />
            <View style={styles.userTextCol}>
              <Text style={styles.userName}>{user?.full_name || 'Guest Student'}</Text>
              <Text style={styles.userEmail}>{user?.email || 'student@campus.edu'}</Text>
              <View style={styles.badgeRow}>
                <Badge
                  label={user?.role.toUpperCase() || 'BUYER'}
                  variant={
                    user?.role === 'admin'
                      ? 'danger'
                      : user?.role === 'verifier'
                      ? 'ai'
                      : 'primary'
                  }
                  size="sm"
                />
                <Badge label="Verified Student" variant="success" size="sm" />
              </View>
            </View>
          </View>

          <View style={styles.infoDivider} />

          {isEditing ? (
            <View style={styles.editSection}>
              <Input label="Full Name" value={fullName} onChangeText={setFullName} />
              <Input label="Phone Number" value={phone} onChangeText={setPhone} />
              <Input label="College / University" value={collegeName} onChangeText={setCollegeName} />
              <Input label="Student ID / Roll No" value={studentId} onChangeText={setStudentId} />
              <View style={styles.editBtnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setIsEditing(false)}
                  style={{ flex: 1 }}
                />
                <Button title="Save Changes" onPress={handleSaveProfile} style={{ flex: 1 }} />
              </View>
            </View>
          ) : (
            <View style={styles.detailsList}>
              <View style={styles.detailRow}>
                <Feather name="book-open" size={16} color="#6B7280" />
                <Text style={styles.detailLabel}>Campus:</Text>
                <Text style={styles.detailValue}>{user?.college_name || 'University Campus'}</Text>
              </View>

              <View style={styles.detailRow}>
                <Feather name="credit-card" size={16} color="#6B7280" />
                <Text style={styles.detailLabel}>Student ID:</Text>
                <Text style={styles.detailValue}>{user?.student_id || 'STU-2023'}</Text>
              </View>

              <View style={styles.detailRow}>
                <Feather name="phone" size={16} color="#6B7280" />
                <Text style={styles.detailLabel}>Contact Phone:</Text>
                <Text style={styles.detailValue}>{user?.phone || '+91 98765 43210'}</Text>
              </View>

              <TouchableOpacity onPress={() => setIsEditing(true)} style={styles.editProfileBtn}>
                <Feather name="edit-2" size={14} color="#2563EB" />
                <Text style={styles.editProfileText}>Edit Profile Information</Text>
              </TouchableOpacity>
            </View>
          )}
        </Card>

        {/* FR-03: Marketplace Modes Menu */}
        <Text style={styles.menuSectionTitle}>Marketplace Modes</Text>
        <View style={styles.menuGrid}>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/search')}
            style={styles.modeCard}>
            <MaterialCommunityIcons name="shopping" size={24} color="#2563EB" />
            <Text style={styles.modeCardTitle}>Buy</Text>
            <Text style={styles.modeCardSub}>Browse items</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(tabs)/sell')}
            style={styles.modeCard}>
            <MaterialCommunityIcons name="tag-plus" size={24} color="#059669" />
            <Text style={styles.modeCardTitle}>Sell</Text>
            <Text style={styles.modeCardSub}>Create listing</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/my-listings')}
            style={styles.modeCard}>
            <MaterialCommunityIcons name="format-list-bulleted" size={24} color="#D97706" />
            <Text style={styles.modeCardTitle}>My Listings</Text>
            <Text style={styles.modeCardSub}>Manage sales</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/wishlist')}
            style={styles.modeCard}>
            <MaterialCommunityIcons name="heart" size={24} color="#DC2626" />
            <Text style={styles.modeCardTitle}>My Wishlist</Text>
            <Text style={styles.modeCardSub}>Saved products</Text>
          </TouchableOpacity>
        </View>

        {/* Role-Specific Workflows */}
        {(user?.role === 'verifier' || user?.role === 'admin') && (
          <>
            <Text style={styles.menuSectionTitle}>Verification Desk</Text>
            <TouchableOpacity
              onPress={() => router.push('/admin/verifications')}
              style={styles.menuListItem}>
              <View style={[styles.menuListIcon, { backgroundColor: '#FAF5FF' }]}>
                <MaterialCommunityIcons name="shield-check" size={20} color="#7E22CE" />
              </View>
              <View style={styles.menuListText}>
                <Text style={styles.menuListTitle}>Human Verification Queue</Text>
                <Text style={styles.menuListSub}>Inspect pending student listings and AI reports</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          </>
        )}

        {user?.role === 'admin' && (
          <>
            <Text style={styles.menuSectionTitle}>Campus Administration</Text>
            <TouchableOpacity
              onPress={() => router.push('/admin')}
              style={styles.menuListItem}>
              <View style={[styles.menuListIcon, { backgroundColor: '#EFF6FF' }]}>
                <MaterialCommunityIcons name="view-dashboard-outline" size={20} color="#2563EB" />
              </View>
              <View style={styles.menuListText}>
                <Text style={styles.menuListTitle}>Admin Overview Dashboard</Text>
                <Text style={styles.menuListSub}>Platform statistics, orders, listings & revenue</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#9CA3AF" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push('/admin/reports')}
              style={styles.menuListItem}>
              <View style={[styles.menuListIcon, { backgroundColor: '#FEF2F2' }]}>
                <MaterialCommunityIcons name="alert-octagon-outline" size={20} color="#DC2626" />
              </View>
              <View style={styles.menuListText}>
                <Text style={styles.menuListTitle}>Reported Listings & Moderation</Text>
                <Text style={styles.menuListSub}>Investigate scams, inappropriate items, resolve flags</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#9CA3AF" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push('/admin/users')}
              style={styles.menuListItem}>
              <View style={[styles.menuListIcon, { backgroundColor: '#F3F4F6' }]}>
                <MaterialCommunityIcons name="account-group-outline" size={20} color="#374151" />
              </View>
              <View style={styles.menuListText}>
                <Text style={styles.menuListTitle}>User Management</Text>
                <Text style={styles.menuListSub}>Inspect profiles & manage suspensions</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#9CA3AF" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push('/admin/categories')}
              style={styles.menuListItem}>
              <View style={[styles.menuListIcon, { backgroundColor: '#ECFDF5' }]}>
                <MaterialCommunityIcons name="shape-outline" size={20} color="#059669" />
              </View>
              <View style={styles.menuListText}>
                <Text style={styles.menuListTitle}>Category Management</Text>
                <Text style={styles.menuListSub}>Manage marketplace categories & icons</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          </>
        )}

        {/* Account Actions */}
        <Text style={styles.menuSectionTitle}>Preferences & Session</Text>
        <TouchableOpacity
          onPress={() => router.push('/notifications')}
          style={styles.menuListItem}>
          <View style={styles.menuListIcon}>
            <MaterialCommunityIcons name="bell-outline" size={20} color="#4B5563" />
          </View>
          <View style={styles.menuListText}>
            <Text style={styles.menuListTitle}>Notification Center</Text>
            <Text style={styles.menuListSub}>View orders, returns and messages</Text>
          </View>
          <Feather name="chevron-right" size={18} color="#9CA3AF" />
        </TouchableOpacity>

        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <MaterialCommunityIcons name="logout" size={20} color="#DC2626" />
          <Text style={styles.logoutText}>Sign Out of Campus Marketplace</Text>
        </TouchableOpacity>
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
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  switchRoleBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  switchRoleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  userCard: {
    marginBottom: 20,
  },
  userInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E5E7EB',
  },
  userTextCol: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  userEmail: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 14,
  },
  detailsList: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
    width: 90,
  },
  detailValue: {
    fontSize: 13,
    color: '#1F2937',
    flex: 1,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  editProfileText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },
  editSection: {
    gap: 6,
  },
  editBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  menuSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginTop: 8,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  modeCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  modeCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 8,
  },
  modeCardSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  menuListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    marginBottom: 10,
  },
  menuListIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuListText: {
    flex: 1,
  },
  menuListTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  menuListSub: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 16,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC2626',
  },
});
