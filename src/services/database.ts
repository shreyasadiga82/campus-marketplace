import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isLiveSupabaseConfigured } from './supabase';
import {
  UserProfile,
  Category,
  ProductListing,
  Order,
  WishlistItem,
  Conversation,
  Message,
  NotificationItem,
  FlagReport,
  VerificationRequest,
  SearchFilters,
  UserRole,
  OrderStatus,
} from '@/types/marketplace';
import { CATEGORIES_DATA } from '@/constants/campus';

const memoryStorage = new Map<string, string>();

const safeStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (typeof window !== 'undefined' || (globalThis as any).nativeCallSyncHook) {
        const val = await AsyncStorage.getItem(key);
        if (val) return val;
      }
    } catch {}
    return memoryStorage.get(key) || null;
  },
  async setItem(key: string, val: string): Promise<void> {
    try {
      if (typeof window !== 'undefined' || (globalThis as any).nativeCallSyncHook) {
        await AsyncStorage.setItem(key, val);
      }
    } catch {}
    memoryStorage.set(key, val);
  },
  async removeItem(key: string): Promise<void> {
    try {
      if (typeof window !== 'undefined' || (globalThis as any).nativeCallSyncHook) {
        await AsyncStorage.removeItem(key);
      }
    } catch {}
    memoryStorage.delete(key);
  },
  async multiSet(pairs: [string, string][]): Promise<void> {
    try {
      if (typeof window !== 'undefined' || (globalThis as any).nativeCallSyncHook) {
        await AsyncStorage.multiSet(pairs);
      }
    } catch {}
    for (const [k, v] of pairs) {
      memoryStorage.set(k, v);
    }
  },
};

const STORAGE_KEYS = {
  USERS: '@campus_market_users',
  CURRENT_USER: '@campus_market_current_user',
  CATEGORIES: '@campus_market_categories',
  LISTINGS: '@campus_market_listings',
  WISHLIST: '@campus_market_wishlist',
  ORDERS: '@campus_market_orders',
  CONVERSATIONS: '@campus_market_conversations',
  MESSAGES: '@campus_market_messages',
  NOTIFICATIONS: '@campus_market_notifications',
  REPORTS: '@campus_market_reports',
  VERIFICATIONS: '@campus_market_verifications',
};

class DatabaseService {
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;

    try {
      // Initialize system categories taxonomy if not present
      const storedCategories = await safeStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (!storedCategories) {
        await safeStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(CATEGORIES_DATA));
      }

      // Initialize empty storage tables (no dummy/fake records)
      const storedListings = await safeStorage.getItem(STORAGE_KEYS.LISTINGS);
      if (!storedListings) {
        await safeStorage.multiSet([
          [STORAGE_KEYS.USERS, JSON.stringify([])],
          [STORAGE_KEYS.LISTINGS, JSON.stringify([])],
          [STORAGE_KEYS.WISHLIST, JSON.stringify([])],
          [STORAGE_KEYS.ORDERS, JSON.stringify([])],
          [STORAGE_KEYS.CONVERSATIONS, JSON.stringify([])],
          [STORAGE_KEYS.MESSAGES, JSON.stringify([])],
          [STORAGE_KEYS.NOTIFICATIONS, JSON.stringify([])],
          [STORAGE_KEYS.REPORTS, JSON.stringify([])],
          [STORAGE_KEYS.VERIFICATIONS, JSON.stringify([])],
        ]);
      }
      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize database service:', error);
    }
  }

  // ==========================================
  // AUTHENTICATION & PROFILES
  // ==========================================

  async getCurrentUser(): Promise<UserProfile | null> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();
          if (profile) return profile as UserProfile;
        }
      } catch (e) {
        console.warn('Live Supabase getUser error, checking local session:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    return data ? JSON.parse(data) : null;
  }

  async setCurrentUser(user: UserProfile | null): Promise<void> {
    if (user) {
      await safeStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      await safeStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  }

  async getAllUsers(): Promise<UserProfile[]> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      try {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false });
        if (data) return data as UserProfile[];
      } catch (e) {
        console.warn('Live Supabase getAllUsers fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.USERS);
    return data ? JSON.parse(data) : [];
  }

  async registerUser(userData: {
    fullName: string;
    email: string;
    password?: string;
    collegeName: string;
    phone?: string;
  }): Promise<UserProfile> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      const { data, error } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password || 'CampusSecure@2026',
        options: {
          data: {
            full_name: userData.fullName,
            college_name: userData.collegeName,
            phone: userData.phone || '',
          },
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        const userProfile: UserProfile = profile || {
          id: data.user.id,
          email: userData.email,
          full_name: userData.fullName,
          phone: userData.phone || '',
          college_name: userData.collegeName,
          student_id: `STU-${Math.floor(1000 + Math.random() * 9000)}`,
          role: 'buyer',
          created_at: new Date().toISOString(),
        };

        await this.setCurrentUser(userProfile);
        return userProfile;
      }
    }

    // Local / Offline fallback
    const users = await this.getAllUsers();
    const existing = users.find((u) => u.email.toLowerCase() === userData.email.toLowerCase());
    if (existing) {
      throw new Error('An account with this college email already exists.');
    }

    const newUser: UserProfile = {
      id: `user-${Date.now()}`,
      email: userData.email,
      full_name: userData.fullName,
      phone: userData.phone || '',
      college_name: userData.collegeName,
      student_id: `STU-${Math.floor(1000 + Math.random() * 9000)}`,
      role: 'buyer',
      created_at: new Date().toISOString(),
    };

    users.push(newUser);
    await safeStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    await this.setCurrentUser(newUser);

    await this.createNotification({
      user_id: newUser.id,
      title: 'Welcome to Campus Marketplace!',
      message: 'Your student account is verified. Start exploring listings on your campus.',
      type: 'order_status',
    });

    return newUser;
  }

  async loginUser(email: string, password?: string): Promise<UserProfile> {
    await this.init();

    if (isLiveSupabaseConfigured && password) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        if (profile) {
          if (profile.is_suspended) {
            throw new Error('This account has been suspended by campus administration.');
          }
          await this.setCurrentUser(profile as UserProfile);
          return profile as UserProfile;
        }
      }
    }

    // Fallback to local database
    const users = await this.getAllUsers();
    const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    if (!found) {
      // Auto-register during first login if valid campus email is used
      return this.registerUser({
        fullName: email.split('@')[0].replace('.', ' '),
        email,
        collegeName: 'Campus University',
        phone: '',
      });
    }

    if (found.is_suspended) {
      throw new Error('This account has been suspended by campus moderators.');
    }

    await this.setCurrentUser(found);
    return found;
  }

  async logout(): Promise<void> {
    if (isLiveSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.warn('Live Supabase signOut warning:', e);
      }
    }
    await this.setCurrentUser(null);
  }

  async switchRole(role: UserRole): Promise<UserProfile | null> {
    const current = await this.getCurrentUser();
    if (!current) return null;

    current.role = role;

    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from('profiles')
          .update({ role })
          .eq('id', current.id);
      } catch (e) {
        console.warn('Live Supabase switchRole update fallback:', e);
      }
    }

    const users = await this.getAllUsers();
    const updatedUsers = users.map((u) => (u.id === current.id ? current : u));
    await safeStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers));
    await this.setCurrentUser(current);
    return current;
  }

  async updateProfile(profileData: Partial<UserProfile>): Promise<UserProfile> {
    const current = await this.getCurrentUser();
    if (!current) throw new Error('Not authenticated');

    const updated: UserProfile = { ...current, ...profileData };

    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from('profiles')
          .update(profileData)
          .eq('id', current.id);
      } catch (e) {
        console.warn('Live Supabase updateProfile fallback:', e);
      }
    }

    const users = await this.getAllUsers();
    const updatedUsers = users.map((u) => (u.id === current.id ? updated : u));
    await safeStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers));
    await this.setCurrentUser(updated);
    return updated;
  }

  async toggleUserSuspension(userId: string): Promise<UserProfile> {
    const users = await this.getAllUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found');

    user.is_suspended = !user.is_suspended;

    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from('profiles')
          .update({ is_suspended: user.is_suspended })
          .eq('id', userId);
      } catch (e) {
        console.warn('Live Supabase toggleUserSuspension fallback:', e);
      }
    }

    await safeStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));

    const current = await this.getCurrentUser();
    if (current && current.id === userId) {
      await this.setCurrentUser(user);
    }

    return user;
  }

  // ==========================================
  // CATEGORIES
  // ==========================================

  async getCategories(): Promise<Category[]> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      try {
        const { data } = await supabase
          .from('categories')
          .select('*')
          .order('display_order', { ascending: true });
        if (data && data.length > 0) return data as Category[];
      } catch (e) {
        console.warn('Live Supabase getCategories fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.CATEGORIES);
    return data ? JSON.parse(data) : CATEGORIES_DATA;
  }

  async createCategory(category: Omit<Category, 'id'>): Promise<Category> {
    const categories = await this.getCategories();
    const newCategory: Category = {
      ...category,
      id: `cat-${Date.now()}`,
    };

    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from('categories').insert(newCategory);
      } catch (e) {
        console.warn('Live Supabase createCategory fallback:', e);
      }
    }

    categories.push(newCategory);
    await safeStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    return newCategory;
  }

  // ==========================================
  // PRODUCT LISTINGS (CRUD, SEARCH, FILTER, PAGINATION)
  // Scalable for 10,000+ monthly active campus users
  // ==========================================

  async getListings(filters?: SearchFilters): Promise<ProductListing[]> {
    await this.init();

    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const offset = (page - 1) * limit;

    if (isLiveSupabaseConfigured) {
      try {
        let query = supabase
          .from('listings')
          .select('*, seller:profiles(*), category:categories(*)')
          .eq('status', 'approved');

        if (filters?.query && filters.query.trim()) {
          const q = filters.query.trim();
          query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%,meetup_location.ilike.%${q}%`);
        }

        if (filters?.category_id && filters.category_id !== 'all') {
          query = query.eq('category_id', filters.category_id);
        }

        if (filters?.min_price !== undefined) {
          query = query.gte('price', filters.min_price);
        }

        if (filters?.max_price !== undefined) {
          query = query.lte('price', filters.max_price);
        }

        if (filters?.condition && filters.condition !== 'all') {
          query = query.eq('condition', filters.condition);
        }

        if (filters?.sort_by === 'price_low') {
          query = query.order('price', { ascending: true });
        } else if (filters?.sort_by === 'price_high') {
          query = query.order('price', { ascending: false });
        } else if (filters?.sort_by === 'popular') {
          query = query.order('view_count', { ascending: false });
        } else {
          query = query.order('created_at', { ascending: false });
        }

        query = query.range(offset, offset + limit - 1);

        const { data, error } = await query;
        if (!error && data) {
          return data as ProductListing[];
        }
      } catch (e) {
        console.warn('Live Supabase getListings fallback to local:', e);
      }
    }

    // Local / Offline fallback
    const data = await safeStorage.getItem(STORAGE_KEYS.LISTINGS);
    let listings: ProductListing[] = data ? JSON.parse(data) : [];

    const users = await this.getAllUsers();
    const categories = await this.getCategories();

    listings = listings.map((l) => ({
      ...l,
      seller: users.find((u) => u.id === l.seller_id) || l.seller,
      category: categories.find((c) => c.id === l.category_id) || l.category,
    }));

    if (!filters) return listings;

    if (filters.query && filters.query.trim() !== '') {
      const q = filters.query.toLowerCase().trim();
      listings = listings.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          l.meetup_location?.toLowerCase().includes(q)
      );
    }

    if (filters.category_id && filters.category_id !== 'all') {
      listings = listings.filter((l) => l.category_id === filters.category_id);
    }

    if (filters.min_price !== undefined) {
      listings = listings.filter((l) => l.price >= filters.min_price!);
    }
    if (filters.max_price !== undefined) {
      listings = listings.filter((l) => l.price <= filters.max_price!);
    }

    if (filters.condition && filters.condition !== 'all') {
      listings = listings.filter((l) => l.condition === filters.condition);
    }

    if (filters.sort_by === 'price_low') {
      listings.sort((a, b) => a.price - b.price);
    } else if (filters.sort_by === 'price_high') {
      listings.sort((a, b) => b.price - a.price);
    } else if (filters.sort_by === 'popular') {
      listings.sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
    } else {
      listings.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return listings.slice(offset, offset + limit);
  }

  async getListingById(id: string): Promise<ProductListing | null> {
    if (isLiveSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('listings')
          .select('*, seller:profiles(*), category:categories(*)')
          .eq('id', id)
          .single();

        if (!error && data) {
          // Increment view count asynchronously
          await supabase
            .from('listings')
            .update({ view_count: (data.view_count || 0) + 1 })
            .eq('id', id);
          return data as ProductListing;
        }
      } catch (e) {
        console.warn('Live Supabase getListingById fallback:', e);
      }
    }

    const listings = await this.getListings({ limit: 1000 });
    const item = listings.find((l) => l.id === id);
    if (item) {
      item.view_count = (item.view_count || 0) + 1;
      const allData = await safeStorage.getItem(STORAGE_KEYS.LISTINGS);
      if (allData) {
        const rawListings: ProductListing[] = JSON.parse(allData);
        const idx = rawListings.findIndex((l) => l.id === id);
        if (idx !== -1) {
          rawListings[idx].view_count = item.view_count;
          await safeStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(rawListings));
        }
      }
    }
    return item || null;
  }

  async createListing(
    listingData: Omit<ProductListing, 'id' | 'seller_id' | 'created_at' | 'updated_at'>
  ): Promise<ProductListing> {
    const currentUser = await this.getCurrentUser();
    if (!currentUser) throw new Error('You must be logged in to create a listing.');

    const newListing: ProductListing = {
      ...listingData,
      id: `prod-${Date.now()}`,
      seller_id: currentUser.id,
      seller: currentUser,
      status: 'pending_verification',
      view_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from('listings').insert({
          id: newListing.id,
          seller_id: newListing.seller_id,
          category_id: newListing.category_id,
          title: newListing.title,
          description: newListing.description,
          price: newListing.price,
          original_price: newListing.original_price,
          condition: newListing.condition,
          meetup_location: newListing.meetup_location,
          meetup_notes: newListing.meetup_notes,
          contact_phone: newListing.contact_phone,
          status: newListing.status,
          images: newListing.images,
        });

        await supabase.from('verification_requests').insert({
          listing_id: newListing.id,
          status: 'pending',
        });
      } catch (e) {
        console.warn('Live Supabase createListing fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.LISTINGS);
    const listings: ProductListing[] = data ? JSON.parse(data) : [];
    listings.unshift(newListing);
    await safeStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(listings));

    const verData = await safeStorage.getItem(STORAGE_KEYS.VERIFICATIONS);
    const verifications: VerificationRequest[] = verData ? JSON.parse(verData) : [];
    const newVerReq: VerificationRequest = {
      id: `ver-${Date.now()}`,
      listing_id: newListing.id,
      listing: newListing,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    verifications.unshift(newVerReq);
    await safeStorage.setItem(STORAGE_KEYS.VERIFICATIONS, JSON.stringify(verifications));

    await this.createNotification({
      user_id: currentUser.id,
      title: 'Listing Submitted for Campus Verification',
      message: `Your listing "${newListing.title}" is under review by campus moderators.`,
      type: 'order_status',
      reference_id: newListing.id,
      reference_type: 'listing',
    });

    return newListing;
  }

  async updateListing(id: string, updates: Partial<ProductListing>): Promise<ProductListing> {
    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from('listings')
          .update({ ...updates, updated_at: new Date().toISOString() })
          .eq('id', id);
      } catch (e) {
        console.warn('Live Supabase updateListing fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.LISTINGS);
    const listings: ProductListing[] = data ? JSON.parse(data) : [];
    const index = listings.findIndex((l) => l.id === id);
    if (index === -1) throw new Error('Listing not found');

    const updated = {
      ...listings[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    listings[index] = updated;
    await safeStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(listings));
    return updated;
  }

  async deleteListing(id: string): Promise<void> {
    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from('listings').delete().eq('id', id);
      } catch (e) {
        console.warn('Live Supabase deleteListing fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.LISTINGS);
    let listings: ProductListing[] = data ? JSON.parse(data) : [];
    listings = listings.filter((l) => l.id !== id);
    await safeStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(listings));
  }

  async markListingSold(id: string): Promise<ProductListing> {
    return this.updateListing(id, { status: 'sold' });
  }

  // ==========================================
  // WISHLIST
  // ==========================================

  async getWishlist(userId: string): Promise<ProductListing[]> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      try {
        const { data } = await supabase
          .from('wishlists')
          .select('*, listing:listings(*, seller:profiles(*), category:categories(*))')
          .eq('user_id', userId);
        if (data) {
          return data.map((item: any) => item.listing).filter(Boolean);
        }
      } catch (e) {
        console.warn('Live Supabase getWishlist fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.WISHLIST);
    const items: WishlistItem[] = data ? JSON.parse(data) : [];
    const userWishlist = items.filter((w) => w.user_id === userId);

    const listings = await this.getListings({ limit: 1000 });
    return listings.filter((l) => userWishlist.some((w) => w.listing_id === l.id));
  }

  async isInWishlist(userId: string, listingId: string): Promise<boolean> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      try {
        const { data } = await supabase
          .from('wishlists')
          .select('id')
          .eq('user_id', userId)
          .eq('listing_id', listingId)
          .maybeSingle();
        return !!data;
      } catch (e) {
        console.warn('Live Supabase isInWishlist fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.WISHLIST);
    const items: WishlistItem[] = data ? JSON.parse(data) : [];
    return items.some((w) => w.user_id === userId && w.listing_id === listingId);
  }

  async toggleWishlist(userId: string, listingId: string): Promise<boolean> {
    await this.init();

    const exists = await this.isInWishlist(userId, listingId);

    if (isLiveSupabaseConfigured) {
      try {
        if (exists) {
          await supabase
            .from('wishlists')
            .delete()
            .eq('user_id', userId)
            .eq('listing_id', listingId);
          return false;
        } else {
          await supabase.from('wishlists').insert({
            user_id: userId,
            listing_id: listingId,
          });
          return true;
        }
      } catch (e) {
        console.warn('Live Supabase toggleWishlist fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.WISHLIST);
    let items: WishlistItem[] = data ? JSON.parse(data) : [];

    if (exists) {
      items = items.filter((w) => !(w.user_id === userId && w.listing_id === listingId));
      await safeStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(items));
      return false;
    } else {
      items.push({
        id: `wish-${Date.now()}`,
        user_id: userId,
        listing_id: listingId,
        created_at: new Date().toISOString(),
      });
      await safeStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(items));
      return true;
    }
  }

  // ==========================================
  // VERIFICATION WORKFLOW (HUMAN VERIFIERS)
  // ==========================================

  async getVerificationRequests(): Promise<VerificationRequest[]> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      try {
        const { data } = await supabase
          .from('verification_requests')
          .select('*, listing:listings(*, seller:profiles(*), category:categories(*))')
          .order('created_at', { ascending: false });
        if (data) return data as VerificationRequest[];
      } catch (e) {
        console.warn('Live Supabase getVerificationRequests fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.VERIFICATIONS);
    const reqs: VerificationRequest[] = data ? JSON.parse(data) : [];
    const listings = await this.getListings({ limit: 1000 });

    return reqs.map((r) => ({
      ...r,
      listing: listings.find((l) => l.id === r.listing_id) || r.listing,
    }));
  }

  async reviewVerification(
    requestId: string,
    decision: 'approved' | 'rejected',
    remarks?: string
  ): Promise<VerificationRequest> {
    const user = await this.getCurrentUser();

    if (isLiveSupabaseConfigured) {
      try {
        const { data: req } = await supabase
          .from('verification_requests')
          .update({
            status: decision,
            remarks: remarks || '',
            verifier_id: user?.id,
            verifier_name: user?.full_name || 'Campus Verifier',
            reviewed_at: new Date().toISOString(),
          })
          .eq('id', requestId)
          .select()
          .single();

        if (req) {
          await this.updateListing(req.listing_id, {
            status: decision === 'approved' ? 'approved' : 'rejected',
            verification_remarks: remarks,
          });
          return req as VerificationRequest;
        }
      } catch (e) {
        console.warn('Live Supabase reviewVerification fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.VERIFICATIONS);
    const requests: VerificationRequest[] = data ? JSON.parse(data) : [];
    const index = requests.findIndex((r) => r.id === requestId);
    if (index === -1) throw new Error('Verification request not found');

    const req = requests[index];
    req.status = decision;
    req.remarks = remarks || '';
    req.verifier_id = user?.id;
    req.verifier_name = user?.full_name || 'Campus Verifier';
    req.reviewed_at = new Date().toISOString();

    requests[index] = req;
    await safeStorage.setItem(STORAGE_KEYS.VERIFICATIONS, JSON.stringify(requests));

    await this.updateListing(req.listing_id, {
      status: decision === 'approved' ? 'approved' : 'rejected',
      verification_remarks: remarks,
    });

    const listing = await this.getListingById(req.listing_id);
    if (listing) {
      await this.createNotification({
        user_id: listing.seller_id,
        title: decision === 'approved' ? 'Listing Approved!' : 'Listing Needs Revision',
        message:
          decision === 'approved'
            ? `Your item "${listing.title}" was approved and is now live on the marketplace.`
            : `Your item "${listing.title}" was not approved. Remarks: ${remarks || 'Review campus guidelines'}`,
        type: decision === 'approved' ? 'listing_approved' : 'listing_rejected',
        reference_id: listing.id,
        reference_type: 'listing',
      });
    }

    return req;
  }

  // ==========================================
  // FLAG REPORTS & MODERATION
  // ==========================================

  async getReports(): Promise<FlagReport[]> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      try {
        const { data } = await supabase
          .from('reports')
          .select('*, listing:listings(*)')
          .order('created_at', { ascending: false });
        if (data) return data as FlagReport[];
      } catch (e) {
        console.warn('Live Supabase getReports fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.REPORTS);
    const reports: FlagReport[] = data ? JSON.parse(data) : [];
    const listings = await this.getListings({ limit: 1000 });

    return reports.map((r) => ({
      ...r,
      listing: listings.find((l) => l.id === r.listing_id) || r.listing,
    }));
  }

  async createReport(reportData: Omit<FlagReport, 'id' | 'status' | 'created_at' | 'updated_at'>): Promise<FlagReport> {
    const newReport: FlagReport = {
      ...reportData,
      id: `rep-${Date.now()}`,
      status: 'open',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from('reports').insert(newReport);
      } catch (e) {
        console.warn('Live Supabase createReport fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.REPORTS);
    const reports: FlagReport[] = data ? JSON.parse(data) : [];
    reports.unshift(newReport);
    await safeStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));
    return newReport;
  }

  async updateReportStatus(
    reportId: string,
    status: 'open' | 'under_review' | 'resolved' | 'dismissed',
    adminNotes?: string
  ): Promise<FlagReport> {
    if (isLiveSupabaseConfigured) {
      try {
        const { data } = await supabase
          .from('reports')
          .update({ status, admin_notes: adminNotes, updated_at: new Date().toISOString() })
          .eq('id', reportId)
          .select()
          .single();
        if (data) return data as FlagReport;
      } catch (e) {
        console.warn('Live Supabase updateReportStatus fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.REPORTS);
    const reports: FlagReport[] = data ? JSON.parse(data) : [];
    const index = reports.findIndex((r) => r.id === reportId);
    if (index === -1) throw new Error('Report not found');

    const updated = {
      ...reports[index],
      status,
      admin_notes: adminNotes || reports[index].admin_notes,
      updated_at: new Date().toISOString(),
    };
    reports[index] = updated;
    await safeStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));
    return updated;
  }

  // ==========================================
  // ORDERS & ESCROW PAYMENTS & MEETUPS
  // ==========================================

  async getOrders(userId?: string): Promise<Order[]> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      try {
        let q = supabase
          .from('orders')
          .select('*, listing:listings(*), buyer:profiles!orders_buyer_id_fkey(*), seller:profiles!orders_seller_id_fkey(*)');

        if (userId) {
          q = q.or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
        }
        const { data } = await q.order('created_at', { ascending: false });
        if (data) return data as Order[];
      } catch (e) {
        console.warn('Live Supabase getOrders fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.ORDERS);
    let orders: Order[] = data ? JSON.parse(data) : [];
    const listings = await this.getListings({ limit: 1000 });
    const users = await this.getAllUsers();

    orders = orders.map((o) => ({
      ...o,
      listing: listings.find((l) => l.id === o.listing_id) || o.listing,
      buyer: users.find((u) => u.id === o.buyer_id) || o.buyer,
      seller: users.find((u) => u.id === o.seller_id) || o.seller,
    }));

    if (userId) {
      orders = orders.filter((o) => o.buyer_id === userId || o.seller_id === userId);
    }

    return orders.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  async getOrderById(id: string): Promise<Order | null> {
    const orders = await this.getOrders();
    return orders.find((o) => o.id === id) || null;
  }

  async createOrder(orderParams: {
    listingId: string;
    quantity?: number;
    upiId?: string;
    meetupLocation?: string;
    meetupDate?: string;
    meetupTime?: string;
    notes?: string;
  }): Promise<Order> {
    const currentUser = await this.getCurrentUser();
    if (!currentUser) throw new Error('You must be logged in to place an order.');

    const listing = await this.getListingById(orderParams.listingId);
    if (!listing) throw new Error('Product not found.');
    if (listing.seller_id === currentUser.id) throw new Error('You cannot buy your own product.');

    const platformFee = 10;
    const quantity = orderParams.quantity || 1;
    const amount = listing.price * quantity;
    const totalAmount = amount + platformFee;

    const orderId = `ord-${Date.now()}`;
    const orderNumber = `CMP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder: Order = {
      id: orderId,
      order_number: orderNumber,
      buyer_id: currentUser.id,
      buyer: currentUser,
      seller_id: listing.seller_id,
      seller: listing.seller,
      listing_id: listing.id,
      listing,
      quantity,
      amount,
      platform_fee: platformFee,
      total_amount: totalAmount,
      status: 'payment_success',
      payment: {
        id: `pay-${Date.now()}`,
        order_id: orderId,
        payment_method: 'UPI',
        upi_id: orderParams.upiId || 'campus.student@upi',
        transaction_ref: `UPI/${new Date().getFullYear()}/TXN${Math.floor(10000000 + Math.random() * 90000000)}`,
        amount: totalAmount,
        status: 'success',
        created_at: new Date().toISOString(),
      },
      meetup: {
        id: `meet-${Date.now()}`,
        order_id: orderId,
        location: orderParams.meetupLocation || listing.meetup_location || 'Central Library Main Gates',
        meetup_date: orderParams.meetupDate || new Date().toISOString().split('T')[0],
        meetup_time: orderParams.meetupTime || '16:00',
        notes: orderParams.notes || '',
        confirmed_by_buyer: true,
        confirmed_by_seller: false,
      },
      tracking_events: [
        {
          id: `track-${Date.now()}-1`,
          order_id: orderId,
          status: 'pending_payment',
          title: 'Order Created',
          description: `Order ${orderNumber} initiated by ${currentUser.full_name}.`,
          created_at: new Date().toISOString(),
        },
        {
          id: `track-${Date.now()}-2`,
          order_id: orderId,
          status: 'payment_success',
          title: 'UPI Payment Confirmed',
          description: `Paid ₹${totalAmount.toLocaleString()} securely held in Campus Escrow.`,
          created_at: new Date().toISOString(),
        },
      ],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from('orders').insert({
          id: newOrder.id,
          order_number: newOrder.order_number,
          buyer_id: newOrder.buyer_id,
          seller_id: newOrder.seller_id,
          listing_id: newOrder.listing_id,
          quantity: newOrder.quantity,
          amount: newOrder.amount,
          platform_fee: newOrder.platform_fee,
          total_amount: newOrder.total_amount,
          status: newOrder.status,
        });
      } catch (e) {
        console.warn('Live Supabase createOrder fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.ORDERS);
    const orders: Order[] = data ? JSON.parse(data) : [];
    orders.unshift(newOrder);
    await safeStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));

    await this.createNotification({
      user_id: currentUser.id,
      title: 'Order Placed & Escrow Secured',
      message: `Your order for "${listing.title}" is confirmed. Meetup scheduled at ${newOrder.meetup?.location}.`,
      type: 'payment_success',
      reference_id: orderId,
      reference_type: 'order',
    });

    await this.createNotification({
      user_id: listing.seller_id,
      title: 'Product Purchased!',
      message: `${currentUser.full_name} purchased your item "${listing.title}". Please confirm the campus meetup.`,
      type: 'product_purchased',
      reference_id: orderId,
      reference_type: 'order',
    });

    return newOrder;
  }

  async updateOrderStatus(orderId: string, status: OrderStatus, eventDescription?: string): Promise<Order> {
    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from('orders')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', orderId);
      } catch (e) {
        console.warn('Live Supabase updateOrderStatus fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.ORDERS);
    const orders: Order[] = data ? JSON.parse(data) : [];
    const index = orders.findIndex((o) => o.id === orderId);
    if (index === -1) throw new Error('Order not found');

    const order = orders[index];
    order.status = status;
    order.updated_at = new Date().toISOString();

    const titles: Record<OrderStatus, string> = {
      pending_payment: 'Payment Pending',
      payment_success: 'Payment Confirmed',
      confirmed: 'Order Confirmed by Seller',
      ready_for_meetup: 'Ready for Campus Meetup',
      completed: 'Exchange Completed & Funds Released',
      cancelled: 'Order Cancelled',
      return_requested: 'Return Requested',
      refunded: 'Payment Refunded',
    };

    if (!order.tracking_events) order.tracking_events = [];
    order.tracking_events.push({
      id: `track-${Date.now()}`,
      order_id: orderId,
      status,
      title: titles[status],
      description: eventDescription || `Status changed to ${status.replace(/_/g, ' ')}.`,
      created_at: new Date().toISOString(),
    });

    orders[index] = order;
    await safeStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));

    await this.createNotification({
      user_id: order.buyer_id,
      title: `Order Update: ${titles[status]}`,
      message: `Your order #${order.order_number} is now ${status.replace(/_/g, ' ')}.`,
      type: 'order_status',
      reference_id: order.id,
      reference_type: 'order',
    });

    return order;
  }

  async updateMeetupDetails(
    orderId: string,
    details: { location: string; date: string; time: string; notes?: string }
  ): Promise<Order> {
    const data = await safeStorage.getItem(STORAGE_KEYS.ORDERS);
    const orders: Order[] = data ? JSON.parse(data) : [];
    const index = orders.findIndex((o) => o.id === orderId);
    if (index === -1) throw new Error('Order not found');

    const order = orders[index];
    order.meetup = {
      id: order.meetup?.id || `meet-${Date.now()}`,
      order_id: orderId,
      location: details.location,
      meetup_date: details.date,
      meetup_time: details.time,
      notes: details.notes || order.meetup?.notes,
      confirmed_by_buyer: true,
      confirmed_by_seller: true,
    };
    order.status = 'ready_for_meetup';
    order.updated_at = new Date().toISOString();

    if (!order.tracking_events) order.tracking_events = [];
    order.tracking_events.push({
      id: `track-${Date.now()}`,
      order_id: orderId,
      status: 'ready_for_meetup',
      title: 'Meetup Location Agreed',
      description: `Agreed to meet at ${details.location} on ${details.date} at ${details.time}.`,
      created_at: new Date().toISOString(),
    });

    orders[index] = order;
    await safeStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    return order;
  }

  async requestReturn(orderId: string, reason: string): Promise<Order> {
    const order = await this.getOrderById(orderId);
    if (!order) throw new Error('Order not found');

    const updated = await this.updateOrderStatus(
      orderId,
      'return_requested',
      `Buyer requested return. Reason: ${reason}`
    );

    await this.createNotification({
      user_id: order.seller_id,
      title: 'Return Requested',
      message: `Buyer requested a return for order #${order.order_number}: "${reason}"`,
      type: 'order_status',
      reference_id: order.id,
      reference_type: 'order',
    });

    return updated;
  }

  async processReturnDecision(orderId: string, approved: boolean, remarks?: string): Promise<Order> {
    const order = await this.getOrderById(orderId);
    if (!order) throw new Error('Order not found');

    const newStatus: OrderStatus = approved ? 'refunded' : 'completed';
    const updated = await this.updateOrderStatus(
      orderId,
      newStatus,
      approved
        ? `Return approved by moderation. Refund of ₹${order.total_amount} processed via UPI.`
        : `Return rejected. Remarks: ${remarks || 'Item delivered as described.'}`
    );

    await this.createNotification({
      user_id: order.buyer_id,
      title: approved ? 'Refund Processed' : 'Return Request Rejected',
      message: approved
        ? `Refund of ₹${order.total_amount} was successfully credited to your UPI account.`
        : `Return was not approved: ${remarks || 'Contact support for details.'}`,
      type: approved ? 'refund_processed' : 'order_status',
      reference_id: order.id,
      reference_type: 'order',
    });

    return updated;
  }

  // ==========================================
  // REAL-TIME CHAT & CAMPUS MESSAGING
  // ==========================================

  async getConversations(userId: string): Promise<Conversation[]> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      try {
        const { data } = await supabase
          .from('conversations')
          .select('*, other_user:profiles!conversations_seller_id_fkey(*)')
          .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
          .order('last_message_time', { ascending: false });
        if (data) return data as Conversation[];
      } catch (e) {
        console.warn('Live Supabase getConversations fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
    const conversations: Conversation[] = data ? JSON.parse(data) : [];
    const users = await this.getAllUsers();

    return conversations
      .filter((c) => c.participant_ids.includes(userId))
      .map((c) => {
        const otherUserId = c.participant_ids.find((id) => id !== userId);
        const otherUser = users.find((u) => u.id === otherUserId);
        return {
          ...c,
          other_user: otherUser,
        };
      });
  }

  async getOrCreateConversation(listingId: string, otherUserId: string): Promise<Conversation> {
    const currentUser = await this.getCurrentUser();
    if (!currentUser) throw new Error('You must be logged in to chat.');

    const data = await safeStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
    const conversations: Conversation[] = data ? JSON.parse(data) : [];

    const existing = conversations.find(
      (c) =>
        c.participant_ids.includes(currentUser.id) &&
        c.participant_ids.includes(otherUserId) &&
        (!c.listing_id || c.listing_id === listingId)
    );

    if (existing) {
      const users = await this.getAllUsers();
      const otherUser = users.find((u) => u.id === otherUserId);
      return { ...existing, other_user: otherUser };
    }

    const listing = await this.getListingById(listingId);
    const users = await this.getAllUsers();
    const otherUser = users.find((u) => u.id === otherUserId);

    const newConv: Conversation = {
      id: `conv-${Date.now()}`,
      listing_id: listingId,
      listing_title: listing?.title || 'Campus Item',
      listing_image: listing?.images[0],
      listing_price: listing?.price,
      participant_ids: [currentUser.id, otherUserId],
      other_user: otherUser,
      last_message: 'Conversation started',
      last_message_time: new Date().toISOString(),
      unread_count: 0,
      created_at: new Date().toISOString(),
    };

    conversations.unshift(newConv);
    await safeStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(conversations));
    return newConv;
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      try {
        const { data } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conversationId)
          .order('created_at', { ascending: true });
        if (data) return data as Message[];
      } catch (e) {
        console.warn('Live Supabase getMessages fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.MESSAGES);
    const messages: Message[] = data ? JSON.parse(data) : [];
    return messages
      .filter((m) => m.conversation_id === conversationId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }

  async sendMessage(conversationId: string, content: string): Promise<Message> {
    const currentUser = await this.getCurrentUser();
    if (!currentUser) throw new Error('You must be logged in to send a message.');

    const newMessage: Message = {
      id: `msg-${Date.now()}`,
      conversation_id: conversationId,
      sender_id: currentUser.id,
      sender_name: currentUser.full_name,
      content,
      created_at: new Date().toISOString(),
    };

    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from('messages').insert({
          id: newMessage.id,
          conversation_id: newMessage.conversation_id,
          sender_id: newMessage.sender_id,
          sender_name: newMessage.sender_name,
          content: newMessage.content,
        });
      } catch (e) {
        console.warn('Live Supabase sendMessage fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.MESSAGES);
    const messages: Message[] = data ? JSON.parse(data) : [];
    messages.push(newMessage);
    await safeStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(messages));

    const convData = await safeStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
    const conversations: Conversation[] = convData ? JSON.parse(convData) : [];
    const convIndex = conversations.findIndex((c) => c.id === conversationId);
    if (convIndex !== -1) {
      conversations[convIndex].last_message = content;
      conversations[convIndex].last_message_time = newMessage.created_at;
      await safeStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(conversations));
    }

    return newMessage;
  }

  // ==========================================
  // NOTIFICATIONS
  // ==========================================

  async getNotifications(userId: string): Promise<NotificationItem[]> {
    await this.init();

    if (isLiveSupabaseConfigured) {
      try {
        const { data } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });
        if (data) return data as NotificationItem[];
      } catch (e) {
        console.warn('Live Supabase getNotifications fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const notifications: NotificationItem[] = data ? JSON.parse(data) : [];
    return notifications
      .filter((n) => n.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  async markNotificationRead(id: string): Promise<void> {
    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('id', id);
      } catch (e) {
        console.warn('Live Supabase markNotificationRead fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const notifications: NotificationItem[] = data ? JSON.parse(data) : [];
    const index = notifications.findIndex((n) => n.id === id);
    if (index !== -1) {
      notifications[index].is_read = true;
      await safeStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
    }
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (isLiveSupabaseConfigured) {
      try {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('user_id', userId);
      } catch (e) {
        console.warn('Live Supabase markAllNotificationsRead fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const notifications: NotificationItem[] = data ? JSON.parse(data) : [];
    const updated = notifications.map((n) => (n.user_id === userId ? { ...n, is_read: true } : n));
    await safeStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(updated));
  }

  async createNotification(notification: Omit<NotificationItem, 'id' | 'is_read' | 'created_at'>): Promise<NotificationItem> {
    const newNotif: NotificationItem = {
      ...notification,
      id: `notif-${Date.now()}`,
      is_read: false,
      created_at: new Date().toISOString(),
    };

    if (isLiveSupabaseConfigured) {
      try {
        await supabase.from('notifications').insert(newNotif);
      } catch (e) {
        console.warn('Live Supabase createNotification fallback:', e);
      }
    }

    const data = await safeStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const notifications: NotificationItem[] = data ? JSON.parse(data) : [];
    notifications.unshift(newNotif);
    await safeStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));

    return newNotif;
  }

  // ==========================================
  // ADMIN DASHBOARD STATS
  // ==========================================

  async getAdminStats(): Promise<{
    totalUsers: number;
    activeListings: number;
    pendingVerifications: number;
    reportedListings: number;
    totalOrders: number;
    totalRevenue: number;
  }> {
    const users = await this.getAllUsers();
    const listings = await this.getListings({ limit: 10000 });
    const verifications = await this.getVerificationRequests();
    const reports = await this.getReports();
    const orders = await this.getOrders();

    const activeListings = listings.filter((l) => l.status === 'approved').length;
    const pendingVerifications = verifications.filter((v) => v.status === 'pending').length;
    const openReports = reports.filter((r) => r.status === 'open' || r.status === 'under_review').length;
    const totalRevenue = orders.reduce((sum, o) => sum + (o.status !== 'cancelled' ? o.total_amount : 0), 0);

    return {
      totalUsers: users.length,
      activeListings,
      pendingVerifications,
      reportedListings: openReports,
      totalOrders: orders.length,
      totalRevenue,
    };
  }
}

export const db = new DatabaseService();
