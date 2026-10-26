import { create } from 'zustand';
import { db } from '@/services/database';

interface WishlistState {
  wishlistIds: Set<string>;
  isLoading: boolean;
  loadWishlist: (userId: string) => Promise<void>;
  toggleWishlist: (userId: string, listingId: string) => Promise<boolean>;
  isWishlisted: (listingId: string) => boolean;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  wishlistIds: new Set<string>(),
  isLoading: false,

  loadWishlist: async (userId: string) => {
    try {
      set({ isLoading: true });
      const items = await db.getWishlist(userId);
      const ids = new Set(items.map((i) => i.id));
      set({ wishlistIds: ids, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  toggleWishlist: async (userId: string, listingId: string) => {
    const isAdded = await db.toggleWishlist(userId, listingId);
    set((state) => {
      const next = new Set(state.wishlistIds);
      if (isAdded) {
        next.add(listingId);
      } else {
        next.delete(listingId);
      }
      return { wishlistIds: next };
    });
    return isAdded;
  },

  isWishlisted: (listingId: string) => {
    return get().wishlistIds.has(listingId);
  },
}));
