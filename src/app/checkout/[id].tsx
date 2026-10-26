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
import { useLocalSearchParams, router } from 'expo-router';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { db } from '@/services/database';
import { paymentService } from '@/services/payment';
import { ProductListing } from '@/types/marketplace';
import { CAMPUS_MEETUP_LOCATIONS } from '@/constants/campus';
import { useAuthStore } from '@/store/authStore';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function CheckoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();

  const [listing, setListing] = useState<ProductListing | null>(null);
  const [loading, setLoading] = useState(true);

  // Meetup parameters
  const [meetupLocation, setMeetupLocation] = useState(CAMPUS_MEETUP_LOCATIONS[0].name);
  const [meetupDate, setMeetupDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [meetupTime, setMeetupTime] = useState('16:30');
  const [meetupNotes, setMeetupNotes] = useState('');

  // Payment method
  const [upiProvider, setUpiProvider] = useState<'gpay' | 'phonepe' | 'paytm' | 'custom'>('gpay');
  const [customUpiId, setCustomUpiId] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    if (id) {
      db.getListingById(id)
        .then((item) => {
          setListing(item);
          if (item?.meetup_location) {
            setMeetupLocation(item.meetup_location);
          }
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Preparing checkout..." />
      </View>
    );
  }

  if (!listing) {
    return (
      <View style={styles.center}>
        <Text>Listing not found</Text>
      </View>
    );
  }

  const platformFee = 10;
  const totalAmount = listing.price + platformFee;

  const handlePayNow = async () => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }

    if (upiProvider === 'custom' && !customUpiId.includes('@')) {
      Alert.alert('Invalid UPI ID', 'Please enter a valid UPI Virtual Payment Address (e.g. name@bank)');
      return;
    }

    setProcessingPayment(true);

    try {
      // 1. Initiate Payment with PaymentService abstraction
      const paymentResult = await paymentService.initiatePayment({
        orderId: `temp-${Date.now()}`,
        amount: totalAmount,
        provider: upiProvider === 'custom' ? 'custom_upi' : upiProvider,
        upiId: upiProvider === 'custom' ? customUpiId : `${user.email.split('@')[0]}@${upiProvider}`,
      });

      if (!paymentResult.success || !paymentResult.payment) {
        throw new Error(paymentResult.errorMessage || 'Payment authorization failed');
      }

      // 2. Create Order in Database
      const newOrder = await db.createOrder({
        listingId: listing.id,
        quantity: 1,
        upiId: paymentResult.payment.upi_id,
        meetupLocation,
        meetupDate,
        meetupTime,
        notes: meetupNotes,
      });

      // 3. Mark Listing as Sold
      await db.markListingSold(listing.id);

      Alert.alert(
        'UPI Payment Successful!',
        `Transaction Ref: ${paymentResult.payment.transaction_ref}\nAmount: ₹${totalAmount.toLocaleString()}\nFunds securely held in Campus Escrow until physical item exchange.`,
        [
          {
            text: 'Track Order & Meetup',
            onPress: () => router.replace(`/tracking/${newOrder.id}`),
          },
        ]
      );
    } catch (e: any) {
      Alert.alert('Payment Error', e.message || 'Could not complete UPI payment.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const imageUrl = listing.images?.[0] || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Order Item Summary */}
        <Card style={styles.itemSummaryCard}>
          <Image source={{ uri: imageUrl }} style={styles.itemImage} />
          <View style={styles.itemDetails}>
            <Text numberOfLines={2} style={styles.itemTitle}>
              {listing.title}
            </Text>
            <View style={styles.badgeRow}>
              <Badge label={listing.condition} variant="primary" size="sm" />
              <Badge label="Campus Verified" variant="success" size="sm" />
            </View>
            <Text style={styles.itemPrice}>₹{listing.price.toLocaleString()}</Text>
          </View>
        </Card>

        {/* Campus Meetup Agreement */}
        <Text style={styles.sectionTitle}>1. Schedule Campus Meetup</Text>
        <Card style={styles.sectionCard}>
          <Text style={styles.inputLabel}>Campus Location</Text>
          <View style={styles.locationSelector}>
            {CAMPUS_MEETUP_LOCATIONS.slice(0, 4).map((loc) => {
              const isSelected = meetupLocation === loc.name;
              return (
                <TouchableOpacity
                  key={loc.id}
                  onPress={() => setMeetupLocation(loc.name)}
                  style={[styles.locPill, isSelected && styles.locPillActive]}>
                  <Text style={[styles.locPillText, isSelected && styles.locPillTextActive]}>
                    {loc.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.timeRow}>
            <View style={{ flex: 1 }}>
              <Input label="Meetup Date" value={meetupDate} onChangeText={setMeetupDate} />
            </View>
            <View style={{ flex: 1 }}>
              <Input label="Time" value={meetupTime} onChangeText={setMeetupTime} />
            </View>
          </View>

          <Input
            label="Note for Seller (Optional)"
            placeholder="e.g. Will meet near library entrance steps"
            value={meetupNotes}
            onChangeText={setMeetupNotes}
          />
        </Card>

        {/* UPI Payment Options */}
        <Text style={styles.sectionTitle}>2. Choose UPI Payment Method</Text>
        <Card style={styles.sectionCard}>
          <TouchableOpacity
            onPress={() => setUpiProvider('gpay')}
            style={[styles.paymentOption, upiProvider === 'gpay' && styles.paymentOptionActive]}>
            <MaterialCommunityIcons name="google" size={22} color="#4285F4" />
            <Text style={styles.paymentOptionText}>Google Pay UPI</Text>
            {upiProvider === 'gpay' && (
              <MaterialCommunityIcons name="check-circle" size={18} color="#2563EB" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setUpiProvider('phonepe')}
            style={[styles.paymentOption, upiProvider === 'phonepe' && styles.paymentOptionActive]}>
            <MaterialCommunityIcons name="cellphone-check" size={22} color="#5F259F" />
            <Text style={styles.paymentOptionText}>PhonePe UPI</Text>
            {upiProvider === 'phonepe' && (
              <MaterialCommunityIcons name="check-circle" size={18} color="#2563EB" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setUpiProvider('paytm')}
            style={[styles.paymentOption, upiProvider === 'paytm' && styles.paymentOptionActive]}>
            <MaterialCommunityIcons name="wallet-outline" size={22} color="#00BAF2" />
            <Text style={styles.paymentOptionText}>Paytm UPI</Text>
            {upiProvider === 'paytm' && (
              <MaterialCommunityIcons name="check-circle" size={18} color="#2563EB" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setUpiProvider('custom')}
            style={[styles.paymentOption, upiProvider === 'custom' && styles.paymentOptionActive]}>
            <MaterialCommunityIcons name="at" size={22} color="#374151" />
            <Text style={styles.paymentOptionText}>Enter Custom UPI VPA ID</Text>
            {upiProvider === 'custom' && (
              <MaterialCommunityIcons name="check-circle" size={18} color="#2563EB" />
            )}
          </TouchableOpacity>

          {upiProvider === 'custom' && (
            <Input
              placeholder="e.g. yourname@okhdfcbank or @icici"
              value={customUpiId}
              onChangeText={setCustomUpiId}
              containerStyle={{ marginTop: 8 }}
            />
          )}

          <View style={styles.escrowNotice}>
            <Feather name="shield" size={16} color="#059669" />
            <Text style={styles.escrowText}>
              <Text style={{ fontWeight: '700' }}>Campus Escrow Protection:</Text> Your money is safely held and only released to the seller after physical meetup verification.
            </Text>
          </View>
        </Card>

        {/* Price Breakdown */}
        <Text style={styles.sectionTitle}>3. Price Summary</Text>
        <Card style={styles.sectionCard}>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Product Price</Text>
            <Text style={styles.priceValue}>₹{listing.price.toLocaleString()}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Campus Escrow Security Fee</Text>
            <Text style={styles.priceValue}>₹{platformFee}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.priceRow}>
            <Text style={styles.totalLabel}>Total Payable Amount</Text>
            <Text style={styles.totalValue}>₹{totalAmount.toLocaleString()}</Text>
          </View>
        </Card>
      </ScrollView>

      {/* Sticky Pay Button */}
      <View style={styles.bottomBar}>
        <View style={styles.totalCol}>
          <Text style={styles.bottomTotalLabel}>Total</Text>
          <Text style={styles.bottomTotalAmount}>₹{totalAmount.toLocaleString()}</Text>
        </View>
        <Button
          title={processingPayment ? 'Authorizing UPI...' : `Pay ₹${totalAmount.toLocaleString()} via UPI`}
          loading={processingPayment}
          onPress={handlePayNow}
          style={{ flex: 1 }}
        />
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
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  itemSummaryCard: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  itemDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
    marginTop: 6,
  },
  sectionCard: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
    marginBottom: 6,
  },
  locationSelector: {
    gap: 6,
    marginBottom: 12,
  },
  locPill: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  locPillActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  locPillText: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '500',
  },
  locPillTextActive: {
    color: '#2563EB',
    fontWeight: '700',
  },
  timeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    marginBottom: 8,
    gap: 10,
  },
  paymentOptionActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  paymentOptionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  escrowNotice: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#ECFDF5',
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
    alignItems: 'flex-start',
  },
  escrowText: {
    fontSize: 12,
    color: '#065F46',
    flex: 1,
    lineHeight: 16,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: '#4B5563',
  },
  priceValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2563EB',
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
    gap: 12,
  },
  totalCol: {
    paddingRight: 8,
  },
  bottomTotalLabel: {
    fontSize: 11,
    color: '#6B7280',
  },
  bottomTotalAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
});
