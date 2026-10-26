import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { db } from '@/services/database';
import { UserProfile } from '@/types/marketplace';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function AdminUsersScreen() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    try {
      const all = await db.getAllUsers();
      setUsers(all);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleSuspend = async (user: UserProfile) => {
    const action = user.is_suspended ? 'Unsuspend' : 'Suspend';
    Alert.alert(
      `${action} User`,
      `Are you sure you want to ${action.toLowerCase()} ${user.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: action,
          style: user.is_suspended ? 'default' : 'destructive',
          onPress: async () => {
            await db.toggleUserSuspension(user.id);
            await loadUsers();
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading user directory..." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.header}>Registered Campus Users ({users.length})</Text>

        {users.map((u) => {
          const avatarUrl =
            u.avatar_url ||
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';

          return (
            <Card key={u.id} style={styles.userCard}>
              <View style={styles.userRow}>
                <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                <View style={styles.infoCol}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name}>{u.full_name}</Text>
                    {u.is_suspended && <Badge label="SUSPENDED" variant="danger" size="sm" />}
                  </View>
                  <Text style={styles.email}>{u.email}</Text>
                  <Text style={styles.college}>{u.college_name}</Text>
                  <View style={styles.badgeRow}>
                    <Badge label={u.role.toUpperCase()} variant="primary" size="sm" />
                    <Text style={styles.idText}>ID: {u.student_id || 'STU'}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.cardActions}>
                <TouchableOpacity
                  onPress={() => handleToggleSuspend(u)}
                  style={[
                    styles.actionBtn,
                    u.is_suspended ? styles.unsuspendBtn : styles.suspendBtn,
                  ]}>
                  <Text
                    style={[
                      styles.actionBtnText,
                      u.is_suspended ? styles.unsuspendText : styles.suspendText,
                    ]}>
                    {u.is_suspended ? 'Reactivate Account' : 'Suspend Account'}
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>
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
  },
  header: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  userCard: {
    marginBottom: 12,
    padding: 14,
  },
  userRow: {
    flexDirection: 'row',
    gap: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#E5E7EB',
  },
  infoCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  email: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  college: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  idText: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  cardActions: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  suspendBtn: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  suspendText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC2626',
  },
  unsuspendBtn: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  unsuspendText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
});
