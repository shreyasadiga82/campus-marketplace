import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';

export interface ImageUploadResult {
  url: string;
  success: boolean;
  error?: string;
}

export async function pickImagesFromGallery(limit: number = 5): Promise<string[]> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Permission to access photos is required to upload product images.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 0.8,
  });

  if (result.canceled || !result.assets) {
    return [];
  }

  return result.assets.map((asset) => asset.uri);
}

export async function takePhotoWithCamera(): Promise<string | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Camera permission is required to photograph the product.');
  }

  const result = await ImagePicker.launchCameraAsync({
    quality: 0.8,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  return result.assets[0].uri;
}

export async function uploadImageToStorage(
  uri: string,
  listingId: string,
  index: number
): Promise<string> {
  // If uri is already a remote web URL, keep it
  if (uri.startsWith('http://') || uri.startsWith('https://')) {
    return uri;
  }

  try {
    const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    // Check if real supabase is configured
    if (supabaseUrl && !supabaseUrl.includes('placeholder')) {
      const response = await fetch(uri);
      const blob = await response.blob();
      const filename = `listing-${listingId}-${index}-${Date.now()}.jpg`;
      const { data, error } = await supabase.storage
        .from('marketplace-images')
        .upload(filename, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (!error && data) {
        const { data: publicUrlData } = supabase.storage
          .from('marketplace-images')
          .getPublicUrl(filename);
        return publicUrlData.publicUrl;
      }
    }
  } catch (e) {
    console.warn('Storage upload fallback to local URI:', e);
  }

  // Fallback: use local or cached URI directly
  return uri;
}
