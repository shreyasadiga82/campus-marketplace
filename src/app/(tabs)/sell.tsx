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
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { db } from '@/services/database';
import { aiService } from '@/services/ai';
import { pickImagesFromGallery, takePhotoWithCamera } from '@/services/storage';
import { Category, ProductCondition, AIVerificationResult } from '@/types/marketplace';
import { CAMPUS_MEETUP_LOCATIONS } from '@/constants/campus';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { useAuthStore } from '@/store/authStore';

export default function SellScreen() {
  const { user } = useAuthStore();
  const [step, setStep] = useState<number>(1);
  const [categories, setCategories] = useState<Category[]>([]);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Good');
  const [meetupLocation, setMeetupLocation] = useState(CAMPUS_MEETUP_LOCATIONS[0].name);
  const [meetupNotes, setMeetupNotes] = useState('');
  const [images, setImages] = useState<string[]>([]);

  // AI & Submission state
  const [aiResult, setAiResult] = useState<AIVerificationResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    db.getCategories().then((cats) => {
      setCategories(cats);
      if (cats.length > 0) setCategoryId(cats[0].id);
    });
  }, []);

  const handlePickImages = async () => {
    try {
      const picked = await pickImagesFromGallery(6);
      if (picked.length > 0) {
        setImages((prev) => [...prev, ...picked].slice(0, 6));
        setErrors((prev) => ({ ...prev, images: '' }));
      }
    } catch (e: any) {
      Alert.alert('Image Picker Error', e.message || 'Could not pick images');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const photoUri = await takePhotoWithCamera();
      if (photoUri) {
        setImages((prev) => [...prev, photoUri].slice(0, 6));
        setErrors((prev) => ({ ...prev, images: '' }));
      }
    } catch (e: any) {
      Alert.alert('Camera Error', e.message || 'Could not take photo');
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Step 1 Validation
  const validateStep1 = () => {
    const errs: { [key: string]: string } = {};
    if (title.trim().length < 4) errs.title = 'Title must be at least 4 characters.';
    if (description.trim().length < 15)
      errs.description = 'Please provide details about condition, usage, and reason for selling.';
    if (!categoryId) errs.categoryId = 'Please select a category.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Step 2 Validation (Enforces >= 3 images)
  const validateStep2 = () => {
    if (images.length < 3) {
      setErrors({ images: 'Minimum 3 images are required for campus safety and AI verification.' });
      return false;
    }
    setErrors({});
    return true;
  };

  // Step 3 Validation
  const validateStep3 = () => {
    const errs: { [key: string]: string } = {};
    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      errs.price = 'Please enter a valid price in ₹.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Run AI Verification before final step
  const handleRunAIVerification = async () => {
    setAiLoading(true);
    try {
      const result = await aiService.verifyListing({
        title,
        description,
        categoryId,
        sellerPrice: parseFloat(price) || 0,
        originalPrice: originalPrice ? parseFloat(originalPrice) : undefined,
        condition,
        imageUris: images,
      });
      setAiResult(result);
      setStep(5);
    } catch (e) {
      console.error('AI check error:', e);
    } finally {
      setAiLoading(false);
    }
  };

  // Final Submission
  const handleFinalSubmit = async () => {
    if (!user) {
      Alert.alert('Login Required', 'Please log in to submit your product listing.');
      router.push('/(auth)/login');
      return;
    }

    setSubmitting(true);
    try {
      await db.createListing({
        title,
        description,
        category_id: categoryId,
        price: parseFloat(price),
        original_price: originalPrice ? parseFloat(originalPrice) : undefined,
        condition,
        meetup_location: meetupLocation,
        meetup_notes: meetupNotes,
        contact_phone: user.phone || '+91 98111 22334',
        status: 'pending_verification',
        images,
        ai_verification: aiResult || undefined,
      });

      Alert.alert(
        'Listing Submitted!',
        'Your listing has been submitted and queued for human verification. It will appear on the marketplace once approved.',
        [
          {
            text: 'View My Listings',
            onPress: () => {
              // Reset form
              setTitle('');
              setDescription('');
              setPrice('');
              setOriginalPrice('');
              setImages([]);
              setStep(1);
              router.push('/my-listings');
            },
          },
        ]
      );
    } catch (e: any) {
      Alert.alert('Submission Error', e.message || 'Failed to submit listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const conditionsList: ProductCondition[] = ['Brand New', 'Like New', 'Good', 'Fair'];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Create Product Listing</Text>
        <Text style={styles.stepIndicator}>Step {step} of 5</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* STEP 1: Basic Information */}
        {step === 1 && (
          <View>
            <Text style={styles.stepTitle}>1. Product Information</Text>
            <Text style={styles.stepSub}>Describe what you are selling to fellow students.</Text>

            <Input
              label="Listing Title *"
              placeholder="e.g. Casio FX-991EX Scientific Calculator"
              value={title}
              onChangeText={setTitle}
              error={errors.title}
            />

            <Text style={styles.inputLabel}>Category *</Text>
            <View style={styles.categoryGrid}>
              {categories.map((c) => {
                const isSelected = categoryId === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setCategoryId(c.id)}
                    style={[styles.catOption, isSelected && styles.catOptionActive]}>
                    <Text
                      style={[styles.catOptionText, isSelected && styles.catOptionTextActive]}>
                      {c.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Input
              label="Description *"
              placeholder="Mention semester used, physical condition, working status, included accessories..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              style={{ minHeight: 90, textAlignVertical: 'top' }}
              error={errors.description}
            />

            <Button
              title="Next: Upload Photos"
              onPress={() => {
                if (validateStep1()) setStep(2);
              }}
              style={styles.nextBtn}
            />
          </View>
        )}

        {/* STEP 2: Enforce >= 3 Images */}
        {step === 2 && (
          <View>
            <Text style={styles.stepTitle}>2. Product Images (Min 3 Required)</Text>
            <Text style={styles.stepSub}>
              Take or upload at least 3 genuine photos from different angles. Clear images speed up
              verification.
            </Text>

            <View style={styles.imageActionRow}>
              <TouchableOpacity onPress={handlePickImages} style={styles.uploadBtn}>
                <Feather name="image" size={20} color="#2563EB" />
                <Text style={styles.uploadBtnText}>Choose from Gallery</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleTakePhoto} style={styles.uploadBtn}>
                <Feather name="camera" size={20} color="#2563EB" />
                <Text style={styles.uploadBtnText}>Take Photo</Text>
              </TouchableOpacity>
            </View>

            {errors.images ? <Text style={styles.errorAlert}>{errors.images}</Text> : null}

            {/* Selected Images Preview Grid */}
            <View style={styles.imagesGrid}>
              {images.map((uri, idx) => (
                <View key={idx} style={styles.imagePreviewWrapper}>
                  <Image source={{ uri }} style={styles.imagePreview} />
                  <TouchableOpacity
                    onPress={() => removeImage(idx)}
                    style={styles.removeImageBadge}>
                    <MaterialCommunityIcons name="close" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                  <View style={styles.imageIndexTag}>
                    <Text style={styles.imageIndexText}>Photo {idx + 1}</Text>
                  </View>
                </View>
              ))}

              {Array.from({ length: Math.max(0, 3 - images.length) }).map((_, idx) => (
                <View key={`placeholder-${idx}`} style={styles.imagePlaceholder}>
                  <Feather name="plus" size={24} color="#9CA3AF" />
                  <Text style={styles.placeholderText}>Required photo</Text>
                </View>
              ))}
            </View>

            <Text style={styles.counterText}>
              {images.length}/6 photos selected ({images.length >= 3 ? '✅ Requirement met' : '⚠️ Need at least 3'})
            </Text>

            <View style={styles.buttonRow}>
              <Button
                title="Back"
                variant="outline"
                onPress={() => setStep(1)}
                style={{ flex: 1 }}
              />
              <Button
                title="Next: Set Price"
                onPress={() => {
                  if (validateStep2()) setStep(3);
                }}
                style={{ flex: 2 }}
              />
            </View>
          </View>
        )}

        {/* STEP 3: Price & Condition */}
        {step === 3 && (
          <View>
            <Text style={styles.stepTitle}>3. Pricing & Condition</Text>
            <Text style={styles.stepSub}>Set a fair student price. Keep it reasonable for quicker campus sales.</Text>

            <Input
              label="Selling Price (₹) *"
              placeholder="e.g. 850"
              keyboardType="numeric"
              value={price}
              onChangeText={setPrice}
              error={errors.price}
            />

            <Input
              label="Original Retail Price (₹) (Optional)"
              placeholder="e.g. 1500 (Used for discount calculation)"
              keyboardType="numeric"
              value={originalPrice}
              onChangeText={setOriginalPrice}
            />

            <Text style={styles.inputLabel}>Item Condition *</Text>
            <View style={styles.conditionRow}>
              {conditionsList.map((cond) => {
                const isSelected = condition === cond;
                return (
                  <TouchableOpacity
                    key={cond}
                    onPress={() => setCondition(cond)}
                    style={[styles.condOption, isSelected && styles.condOptionActive]}>
                    <Text
                      style={[styles.condOptionText, isSelected && styles.condOptionTextActive]}>
                      {cond}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.buttonRow}>
              <Button
                title="Back"
                variant="outline"
                onPress={() => setStep(2)}
                style={{ flex: 1 }}
              />
              <Button
                title="Next: Campus Meetup"
                onPress={() => {
                  if (validateStep3()) setStep(4);
                }}
                style={{ flex: 2 }}
              />
            </View>
          </View>
        )}

        {/* STEP 4: Campus Meetup Preferences */}
        {step === 4 && (
          <View>
            <Text style={styles.stepTitle}>4. Safe Campus Meetup</Text>
            <Text style={styles.stepSub}>
              All transactions happen on campus. Choose a safe, monitored location for physical item inspection.
            </Text>

            <Text style={styles.inputLabel}>Select Campus Exchange Location</Text>
            {CAMPUS_MEETUP_LOCATIONS.map((loc) => {
              const isSelected = meetupLocation === loc.name;
              return (
                <TouchableOpacity
                  key={loc.id}
                  onPress={() => setMeetupLocation(loc.name)}
                  style={[styles.locOption, isSelected && styles.locOptionActive]}>
                  <View style={styles.locRadio}>
                    {isSelected && <View style={styles.locRadioInner} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.locName, isSelected && styles.locNameActive]}>
                      {loc.name}
                    </Text>
                    <Text style={styles.locLandmark}>{loc.landmark}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}

            <Input
              label="Availability / Exchange Notes"
              placeholder="e.g. Free on weekday evenings after 5 PM"
              value={meetupNotes}
              onChangeText={setMeetupNotes}
            />

            <View style={styles.buttonRow}>
              <Button
                title="Back"
                variant="outline"
                onPress={() => setStep(3)}
                style={{ flex: 1 }}
              />
              <Button
                title={aiLoading ? 'Verifying...' : 'Run AI Verification'}
                loading={aiLoading}
                onPress={handleRunAIVerification}
                style={{ flex: 2 }}
              />
            </View>
          </View>
        )}

        {/* STEP 5: AI Verification Results & Final Submit */}
        {step === 5 && (
          <View>
            <Text style={styles.stepTitle}>5. AI Verification Review</Text>
            <Text style={styles.stepSub}>
              Automated quality and price evaluation completed. Review the results below before submitting.
            </Text>

            {aiResult && (
              <Card style={styles.aiCard}>
                <View style={styles.aiHeader}>
                  <Feather name="cpu" size={20} color="#7E22CE" />
                  <Text style={styles.aiCardTitle}>Campus AI Assessment</Text>
                  <Badge
                    label={`${Math.round((aiResult.confidence_score || 0.94) * 100)}% Confidence`}
                    variant="ai"
                    size="sm"
                  />
                </View>

                <View style={styles.comparisonTable}>
                  <View style={styles.comparisonRow}>
                    <Text style={styles.compLabel}>Your Listed Price:</Text>
                    <Text style={styles.compValue}>₹{parseFloat(price).toLocaleString()}</Text>
                  </View>
                  <View style={styles.comparisonRow}>
                    <Text style={styles.compLabel}>AI Suggested Price:</Text>
                    <Text style={[styles.compValue, { color: '#059669' }]}>
                      ₹{aiResult.suggested_price.toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.comparisonRow}>
                    <Text style={styles.compLabel}>Price Status:</Text>
                    <Badge
                      label={aiResult.price_status}
                      variant={
                        aiResult.price_status === 'Reasonable'
                          ? 'success'
                          : aiResult.price_status === 'Low'
                          ? 'primary'
                          : 'warning'
                      }
                      size="sm"
                    />
                  </View>
                  <View style={styles.comparisonRow}>
                    <Text style={styles.compLabel}>Image Quality ({images.length} photos):</Text>
                    <Badge label={aiResult.image_quality} variant="success" size="sm" />
                  </View>
                  <View style={styles.comparisonRow}>
                    <Text style={styles.compLabel}>Listing Completeness:</Text>
                    <Badge label={aiResult.listing_quality} variant="success" size="sm" />
                  </View>
                  <View style={styles.comparisonRow}>
                    <Text style={styles.compLabel}>Suspicious Keywords:</Text>
                    <Badge
                      label={aiResult.suspicious_flag ? 'Flagged' : 'None Detected'}
                      variant={aiResult.suspicious_flag ? 'danger' : 'success'}
                      size="sm"
                    />
                  </View>
                </View>

                {aiResult.remarks ? (
                  <View style={styles.aiRemarksBox}>
                    <Feather name="info" size={14} color="#6B7280" />
                    <Text style={styles.aiRemarksText}>{aiResult.remarks}</Text>
                  </View>
                ) : null}
              </Card>
            )}

            <View style={styles.summaryBox}>
              <Text style={styles.summaryTitle}>Submission Summary</Text>
              <Text style={styles.summaryItem}>• Title: {title}</Text>
              <Text style={styles.summaryItem}>• Condition: {condition}</Text>
              <Text style={styles.summaryItem}>• Meetup: {meetupLocation}</Text>
              <Text style={styles.summaryItem}>• Status: DRAFT → PENDING_VERIFICATION</Text>
            </View>

            <View style={styles.buttonRow}>
              <Button
                title="Edit Details"
                variant="outline"
                onPress={() => setStep(4)}
                style={{ flex: 1 }}
              />
              <Button
                title="Submit Listing"
                loading={submitting}
                onPress={handleFinalSubmit}
                style={{ flex: 2 }}
              />
            </View>
          </View>
        )}
      </ScrollView>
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  stepIndicator: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  stepSub: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 18,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    marginTop: 4,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  catOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  catOptionActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  catOptionText: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '500',
  },
  catOptionTextActive: {
    color: '#2563EB',
    fontWeight: '700',
  },
  imageActionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
  },
  uploadBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },
  errorAlert: {
    color: '#DC2626',
    fontSize: 13,
    marginBottom: 12,
    fontWeight: '500',
  },
  imagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  imagePreviewWrapper: {
    width: '31%',
    height: 100,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#E5E7EB',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  removeImageBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(220,38,38,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageIndexTag: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  imageIndexText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  imagePlaceholder: {
    width: '31%',
    height: 100,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
  },
  placeholderText: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 4,
  },
  counterText: {
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 20,
    fontWeight: '500',
  },
  conditionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  condOption: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  condOptionActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  condOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  condOptionTextActive: {
    color: '#2563EB',
  },
  locOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    marginBottom: 8,
    gap: 12,
  },
  locOptionActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  locRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2563EB',
  },
  locName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  locNameActive: {
    color: '#2563EB',
  },
  locLandmark: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  aiCard: {
    borderColor: '#E9D5FF',
    backgroundColor: '#FAF5FF',
    marginBottom: 16,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  aiCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B21A8',
    flex: 1,
  },
  comparisonTable: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  comparisonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  compLabel: {
    fontSize: 13,
    color: '#4B5563',
  },
  compValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  aiRemarksBox: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    marginTop: 10,
  },
  aiRemarksText: {
    fontSize: 12,
    color: '#6B7280',
    flex: 1,
  },
  summaryBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 20,
    gap: 4,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 4,
  },
  summaryItem: {
    fontSize: 13,
    color: '#6B7280',
  },
  nextBtn: {
    marginTop: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
});
