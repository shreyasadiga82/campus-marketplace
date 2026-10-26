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
} from '@/types/marketplace';
import { CATEGORIES_DATA } from '@/constants/campus';

// Clean initial data - Zero dummy/demo records for production
export const SEED_CATEGORIES: Category[] = CATEGORIES_DATA;
export const SEED_USERS: UserProfile[] = [];
export const SEED_LISTINGS: ProductListing[] = [];
export const SEED_WISHLIST: WishlistItem[] = [];
export const SEED_ORDERS: Order[] = [];
export const SEED_CONVERSATIONS: Conversation[] = [];
export const SEED_MESSAGES: Message[] = [];
export const SEED_NOTIFICATIONS: NotificationItem[] = [];
export const SEED_REPORTS: FlagReport[] = [];
export const SEED_VERIFICATION_REQUESTS: VerificationRequest[] = [];
