export type UserRole = 'buyer' | 'seller' | 'verifier' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  phone?: string;
  college_name: string;
  student_id?: string;
  role: UserRole;
  is_suspended?: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description?: string;
  display_order?: number;
}

export type ProductCondition = 'Brand New' | 'Like New' | 'Good' | 'Fair';

export type ListingStatus = 'draft' | 'pending_verification' | 'approved' | 'rejected' | 'sold';

export interface ProductImage {
  id: string;
  listing_id: string;
  image_url: string;
  display_order: number;
}

export interface ProductListing {
  id: string;
  seller_id: string;
  seller?: UserProfile;
  category_id: string;
  category?: Category;
  title: string;
  description: string;
  price: number;
  original_price?: number;
  condition: ProductCondition;
  meetup_location?: string;
  meetup_notes?: string;
  contact_phone?: string;
  status: ListingStatus;
  verification_remarks?: string;
  images: string[];
  view_count?: number;
  created_at: string;
  updated_at: string;
  ai_verification?: AIVerificationResult;
}

export interface AIVerificationResult {
  id: string;
  listing_id: string;
  suggested_price: number;
  price_status: 'Reasonable' | 'High' | 'Low';
  image_quality: 'Good' | 'Acceptable' | 'Low Quality';
  listing_quality: 'Complete' | 'Needs Details';
  suspicious_flag: boolean;
  confidence_score?: number;
  remarks?: string;
  created_at: string;
}

export interface VerificationRequest {
  id: string;
  listing_id: string;
  listing?: ProductListing;
  verifier_id?: string;
  verifier_name?: string;
  status: 'pending' | 'approved' | 'rejected';
  remarks?: string;
  reviewed_at?: string;
  created_at: string;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  listing_id: string;
  listing?: ProductListing;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name?: string;
  content: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  listing_id?: string;
  listing_title?: string;
  listing_image?: string;
  listing_price?: number;
  participant_ids: string[];
  other_user?: UserProfile;
  last_message?: string;
  last_message_time?: string;
  unread_count?: number;
  created_at: string;
}

export type OrderStatus =
  | 'pending_payment'
  | 'payment_success'
  | 'confirmed'
  | 'ready_for_meetup'
  | 'completed'
  | 'cancelled'
  | 'return_requested'
  | 'refunded';

export interface TrackingEvent {
  id: string;
  order_id: string;
  status: OrderStatus;
  title: string;
  description: string;
  created_at: string;
}

export interface MeetupDetails {
  id: string;
  order_id: string;
  location: string;
  meetup_date: string;
  meetup_time: string;
  notes?: string;
  confirmed_by_buyer: boolean;
  confirmed_by_seller: boolean;
}

export interface PaymentDetails {
  id: string;
  order_id: string;
  payment_method: 'UPI' | 'Card' | 'CampusWallet';
  upi_id?: string;
  transaction_ref: string;
  amount: number;
  status: 'initiated' | 'success' | 'failed' | 'refunded';
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  buyer_id: string;
  buyer?: UserProfile;
  seller_id: string;
  seller?: UserProfile;
  listing_id: string;
  listing?: ProductListing;
  quantity: number;
  amount: number;
  platform_fee: number;
  total_amount: number;
  status: OrderStatus;
  payment?: PaymentDetails;
  meetup?: MeetupDetails;
  tracking_events?: TrackingEvent[];
  created_at: string;
  updated_at: string;
}

export interface ReturnRequest {
  id: string;
  order_id: string;
  order?: Order;
  buyer_id: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'refund_completed';
  refund_amount: number;
  admin_remarks?: string;
  resolution_date?: string;
  created_at: string;
}

export type ReportReason =
  | 'Fake product'
  | 'Incorrect information'
  | 'Inappropriate content'
  | 'Scam'
  | 'Duplicate listing'
  | 'Other';

export interface FlagReport {
  id: string;
  listing_id: string;
  listing?: ProductListing;
  reporter_id: string;
  reporter_name?: string;
  reason: ReportReason;
  details?: string;
  status: 'open' | 'under_review' | 'resolved' | 'dismissed';
  admin_notes?: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type:
    | 'listing_approved'
    | 'listing_rejected'
    | 'product_purchased'
    | 'payment_success'
    | 'payment_failed'
    | 'order_status'
    | 'new_message'
    | 'return_approved'
    | 'refund_processed'
    | 'report_resolved';
  is_read: boolean;
  reference_id?: string;
  reference_type?: 'order' | 'listing' | 'conversation' | 'return';
  created_at: string;
}

export interface SearchFilters {
  query?: string;
  category_id?: string;
  min_price?: number;
  max_price?: number;
  condition?: ProductCondition | 'all';
  sort_by?: 'newest' | 'price_low' | 'price_high' | 'popular';
  page?: number;
  limit?: number;
}

