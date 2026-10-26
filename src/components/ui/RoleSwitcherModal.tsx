import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { UserRole } from '@/types/marketplace';
import { SEED_USERS } from '@/data/seedData';
import { db } from '@/services/database';

interface RoleSwitcherModalProps {
  visible: boolean;
  onClose: () => void;
}

export const RoleSwitcherModal: React.FC<RoleSwitcherModalProps> = ({ visible, onClose }) => {
  const { user, initAuth } = useAuthStore();

  const handleSelectRole = async (targetRole: UserRole) => {
    const targetUser = SEED_USERS.find((u) => u.role === targetRole) || SEED_USERS[0];
    await db.setCurrentUser(targetUser);
    await initAuth();
    onClose();
  };

  const roles: { role: UserRole; title: string; desc: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
    {
      role: 'buyer',
      title: 'Student Buyer',
      desc: 'Browse, search, wishlist, chat, buy with UPI, order tracking & returns',
      icon: 'shopping-outline',
    },
    {
      role: 'seller',
      title: 'Student Seller',
      desc: 'Create listings with 3+ images, AI checks, manage orders & sales',
      icon: 'tag-plus-outline',
    },
    {
      role: 'verifier',
      title: 'Human Verifier',
      desc: 'Review listings in pending queue, inspect AI analysis, approve or reject',
      icon: 'shield-check-outline',
    },
    {
      role: 'admin',
      title: 'Campus Administrator',
      desc: 'Platform statistics, reports moderation, user management & categories',
      icon: 'account-cog-outline',
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity activeOpacity={1} onPress={onClose} style={styles.backdrop}>
        <TouchableOpacity activeOpacity={1} style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Switch Active Role</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>
          <Text style={styles.subtitle}>
            Test the app from different persona perspectives seamlessly:
          </Text>

          {roles.map((item) => {
            const isSelected = user?.role === item.role;
            return (
              <TouchableOpacity
                key={item.role}
                onPress={() => handleSelectRole(item.role)}
                style={[styles.roleItem, isSelected && styles.roleItemSelected]}>
                <View style={[styles.iconContainer, isSelected && styles.iconContainerSelected]}>
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={22}
                    color={isSelected ? '#2563EB' : '#4B5563'}
                  />
                </View>
                <View style={styles.textContainer}>
                  <Text style={[styles.roleTitle, isSelected && styles.roleTitleSelected]}>
                    {item.title}
                  </Text>
                  <Text style={styles.roleDesc}>{item.desc}</Text>
                </View>
                {isSelected && (
                  <MaterialCommunityIcons name="check-circle" size={20} color="#2563EB" />
                )}
              </TouchableOpacity>
            );
          })}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 16,
  },
  roleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    marginBottom: 10,
    backgroundColor: '#F9FAFB',
  },
  roleItemSelected: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconContainerSelected: {
    backgroundColor: '#DBEAFE',
  },
  textContainer: {
    flex: 1,
    marginRight: 8,
  },
  roleTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  roleTitleSelected: {
    color: '#2563EB',
  },
  roleDesc: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
    lineHeight: 15,
  },
});
