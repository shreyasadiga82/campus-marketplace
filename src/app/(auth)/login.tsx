import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { SEED_USERS } from '@/data/seedData';
import { db } from '@/services/database';

export default function LoginScreen() {
  const { login, initAuth } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please enter both college email and password.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const success = await login(email);
      if (success) {
        router.replace('/(tabs)');
      } else {
        setError('Invalid credentials or account suspended.');
      }
    } catch (e: any) {
      setError(e.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (userEmail: string) => {
    const targetUser = SEED_USERS.find((u) => u.email === userEmail) || SEED_USERS[0];
    await db.setCurrentUser(targetUser);
    await initAuth();
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Brand Hero */}
        <View style={styles.brandHero}>
          <View style={styles.logoCircle}>
            <MaterialCommunityIcons name="school-outline" size={42} color="#2563EB" />
          </View>
          <Text style={styles.brandName}>Campus Marketplace</Text>
          <Text style={styles.tagline}>Buy & sell with verified students on campus</Text>
        </View>

        {/* Login Form */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Student Sign In</Text>

          {error ? <Text style={styles.errorAlert}>{error}</Text> : null}

          <Input
            label="College Email"
            placeholder="e.g. alex.buyer@campus.edu"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            leftIcon={<MaterialCommunityIcons name="email-outline" size={18} color="#9CA3AF" />}
          />

          <Input
            label="Password"
            placeholder="Enter your password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            leftIcon={<MaterialCommunityIcons name="lock-outline" size={18} color="#9CA3AF" />}
          />

          <Button
            title="Sign In"
            loading={loading}
            onPress={handleLogin}
            style={styles.loginBtn}
          />

          <View style={styles.registerLinkRow}>
            <Text style={styles.registerPrompt}>New student on campus? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text style={styles.registerLink}>Register here</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Demo Access Bar */}
        <View style={styles.demoSection}>
          <Text style={styles.demoSectionTitle}>1-Click Demo Profiles (For Testing):</Text>
          <View style={styles.demoGrid}>
            <TouchableOpacity
              onPress={() => handleQuickDemo('alex.buyer@campus.edu')}
              style={styles.demoChip}>
              <Text style={styles.demoRole}>Buyer</Text>
              <Text style={styles.demoName}>Alex Sharma</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleQuickDemo('rohan.seller@campus.edu')}
              style={styles.demoChip}>
              <Text style={[styles.demoRole, { color: '#059669' }]}>Seller</Text>
              <Text style={styles.demoName}>Rohan Verma</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleQuickDemo('priya.verifier@campus.edu')}
              style={styles.demoChip}>
              <Text style={[styles.demoRole, { color: '#7E22CE' }]}>Verifier</Text>
              <Text style={styles.demoName}>Priya Iyer</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleQuickDemo('admin.moderator@campus.edu')}
              style={styles.demoChip}>
              <Text style={[styles.demoRole, { color: '#DC2626' }]}>Admin</Text>
              <Text style={styles.demoName}>Campus Admin</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContent: {
    padding: 20,
    justifyContent: 'center',
    minHeight: '100%',
  },
  brandHero: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brandName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1E3A8A',
  },
  tagline: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 20,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  errorAlert: {
    backgroundColor: '#FEF2F2',
    color: '#DC2626',
    padding: 10,
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  loginBtn: {
    marginTop: 8,
  },
  registerLinkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  registerPrompt: {
    fontSize: 13,
    color: '#6B7280',
  },
  registerLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  demoSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  demoSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  demoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  demoChip: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 10,
  },
  demoRole: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
    textTransform: 'uppercase',
  },
  demoName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 2,
  },
});
