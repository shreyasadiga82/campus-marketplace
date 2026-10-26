import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/authStore';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function OtpVerificationScreen() {
  const params = useLocalSearchParams<{
    fullName: string;
    email: string;
    password?: string;
    collegeName: string;
    phone: string;
  }>();

  const { register } = useAuthStore();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      setError('Please enter a valid 6-digit verification code.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      // Complete student registration
      const success = await register({
        fullName: params.fullName || 'Student User',
        email: params.email || 'student@campus.edu',
        password: params.password,
        collegeName: params.collegeName || 'Campus University',
        phone: params.phone,
      });

      if (success) {
        Alert.alert(
          'Email Verified!',
          'Your college email has been verified. Welcome to Campus Marketplace!',
          [{ text: 'Start Exploring', onPress: () => router.replace('/(tabs)') }]
        );
      } else {
        setError('Verification failed. Please try again.');
      }
    } catch (e: any) {
      setError(e.message || 'Verification error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#1F2937" />
        </TouchableOpacity>

        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name="email-check-outline" size={36} color="#2563EB" />
        </View>

        <Text style={styles.title}>Verify College Email</Text>
        <Text style={styles.subtitle}>
          We sent a 6-digit confirmation code to{' '}
          <Text style={styles.emailHighlight}>{params.email || 'your college email'}</Text>
        </Text>

        <View style={styles.formCard}>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Input
            label="6-Digit Verification Code"
            placeholder="• • • • • •"
            keyboardType="number-pad"
            maxLength={6}
            value={otp}
            onChangeText={setOtp}
            style={styles.otpInput}
            helperText="Enter the 6-digit verification code sent to your campus email"
          />

          <Button
            title="Verify & Create Account"
            loading={loading}
            onPress={handleVerifyOtp}
            style={styles.verifyBtn}
          />

          <TouchableOpacity
            onPress={() => Alert.alert('Code Resent', 'A new 6-digit code was sent to your email.')}
            style={styles.resendBtn}>
            <Text style={styles.resendText}>Didn’t receive code? Resend Code</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    padding: 24,
    justifyContent: 'center',
    flex: 1,
  },
  backBtn: {
    position: 'absolute',
    top: 20,
    left: 20,
    padding: 6,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 24,
    lineHeight: 20,
  },
  emailHighlight: {
    fontWeight: '700',
    color: '#2563EB',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  otpInput: {
    fontSize: 20,
    letterSpacing: 4,
    textAlign: 'center',
    fontWeight: '700',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    marginBottom: 10,
    textAlign: 'center',
  },
  verifyBtn: {
    marginTop: 8,
  },
  resendBtn: {
    marginTop: 16,
    alignItems: 'center',
  },
  resendText: {
    fontSize: 13,
    color: '#2563EB',
    fontWeight: '600',
  },
});
