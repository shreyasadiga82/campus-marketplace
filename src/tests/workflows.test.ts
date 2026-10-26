import { db } from '../services/database';
import { aiService } from '../services/ai';
import { paymentService } from '../services/payment';
import { registerSchema, listingSchema } from '../lib/validation';

async function runTestSuite() {
  console.log('🧪 Starting Campus Marketplace Automated Test Suite...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  }

  // TEST 1: User Validation & Registration
  console.log('--- 1. Authentication & Role Authorization ---');
  const validReg = registerSchema.safeParse({
    fullName: 'Test Student',
    email: 'test.student@campus.edu',
    password: 'password123',
    collegeName: 'IIT Delhi',
    phone: '9876543210',
  });
  assert(validReg.success, 'Valid college email passes registration schema');

  const invalidEmailReg = registerSchema.safeParse({
    fullName: 'Fake User',
    email: 'random@gmail.com', // Not a campus email
    password: 'password123',
    collegeName: 'Unknown',
  });
  assert(!invalidEmailReg.success, 'Non-college email is rejected by schema');

  await db.init();
  const testBuyer = await db.loginUser('alex.buyer@campus.edu');
  assert(testBuyer.role === 'buyer', 'Alex Sharma logged in with Buyer role');

  const switched = await db.switchRole('seller');
  assert(switched?.role === 'seller', 'Role switching between Buyer and Seller works');
  await db.switchRole('buyer'); // switch back

  // TEST 2: Product Listing Validation & Creation
  console.log('\n--- 2. Product Listing Creation & Image Enforcing ---');
  const invalidListing = listingSchema.safeParse({
    title: 'Cycle',
    description: 'Good condition cycle for campus travel.',
    categoryId: 'cat-3',
    price: 3000,
    condition: 'Good',
    meetupLocation: 'Library',
    images: ['img1.jpg', 'img2.jpg'], // Less than 3 images
  });
  assert(!invalidListing.success, 'Listing with < 3 images is rejected by schema');

  const validListing = listingSchema.safeParse({
    title: 'Engineering Mechanics Textbook',
    description: 'Third edition book in excellent condition, no marks.',
    categoryId: 'cat-2',
    price: 450,
    condition: 'Like New',
    meetupLocation: 'Central Library Main Gates',
    images: ['img1.jpg', 'img2.jpg', 'img3.jpg'],
  });
  assert(validListing.success, 'Listing with >= 3 images passes schema');

  const createdListing = await db.createListing({
    title: 'Hero Sprint Gear Cycle (Test)',
    description: 'Serviced cycle ready for campus hostel travel.',
    category_id: 'cat-3',
    price: 3500,
    condition: 'Good',
    meetup_location: 'Hostel Block 4 Circle',
    status: 'pending_verification',
    images: ['test1.jpg', 'test2.jpg', 'test3.jpg'],
  });
  assert(
    createdListing.status === 'pending_verification',
    'New listing defaults to PENDING_VERIFICATION'
  );

  // TEST 3: AI Listing Verification Service
  console.log('\n--- 3. AI Verification & Price Analysis ---');
  const aiResult = await aiService.verifyListing({
    title: 'Casio FX-991EX Scientific Calculator',
    description: 'Engineering calculator with complete matrices and vector solver.',
    categoryId: 'cat-1',
    sellerPrice: 850,
    condition: 'Like New',
    originalPrice: 1550,
    imageUris: ['img1.jpg', 'img2.jpg', 'img3.jpg'],
  });
  assert(aiResult.suggested_price > 0, `AI suggested price calculated: ₹${aiResult.suggested_price}`);
  assert(aiResult.image_quality === 'Good', 'AI verified >=3 images as Good quality');
  assert(!aiResult.suspicious_flag, 'AI spam check passed for genuine listing');

  // TEST 4: Human Verification Workflow
  console.log('\n--- 4. Human Verification Workflow ---');
  const pendingRequests = await db.getVerificationRequests();
  assert(pendingRequests.length > 0, 'Verification queue contains pending student listings');

  const firstReq = pendingRequests[0];
  const reviewed = await db.reviewVerification(
    firstReq.id,
    'approved',
    'Verified serial number on campus'
  );
  assert(reviewed.status === 'approved', 'Verifier approved listing with remarks');

  // TEST 5: Search & Filtering
  console.log('\n--- 5. Search & Filtering System ---');
  const searchResults = await db.getListings({ query: 'calculator' });
  assert(searchResults.length > 0, 'Keyword search for "calculator" returned results');

  const categoryFiltered = await db.getListings({ category_id: 'cat-2' });
  assert(
    categoryFiltered.every((l) => l.category_id === 'cat-2'),
    'Category filter returns only selected category items'
  );

  const priceSorted = await db.getListings({ sort_by: 'price_low' });
  assert(
    priceSorted[0].price <= priceSorted[priceSorted.length - 1].price,
    'Price sort ascending works correctly'
  );

  // TEST 6: Wishlist Management
  console.log('\n--- 6. Wishlist Management ---');
  const isAdded = await db.toggleWishlist('user-buyer', 'prod-05');
  assert(isAdded, 'Product added to wishlist');
  const isIn = await db.isInWishlist('user-buyer', 'prod-05');
  assert(isIn, 'Product confirmed in user wishlist');
  const isRemoved = await db.toggleWishlist('user-buyer', 'prod-05');
  assert(!isRemoved, 'Product removed on second toggle (prevents duplicates)');

  // TEST 7: Order System & UPI Payment
  console.log('\n--- 7. Order System & UPI Payment Abstraction ---');
  const paymentRes = await paymentService.initiatePayment({
    orderId: 'test-order-99',
    amount: 860,
    upiId: 'alex.buyer@okhdfcbank',
    provider: 'gpay',
  });
  assert(paymentRes.success, 'UPI Payment initiated and authorized');
  assert(paymentRes.payment?.status === 'success', 'Payment status marked as SUCCESS');

  const newOrder = await db.createOrder({
    listingId: 'prod-01',
    quantity: 1,
    upiId: 'alex.buyer@okhdfcbank',
    meetupLocation: 'Central Library Main Gates',
    meetupDate: '2026-03-25',
    meetupTime: '17:00',
  });
  assert(newOrder.status === 'payment_success', 'Order created with PAYMENT_SUCCESS');
  assert(newOrder.platform_fee === 10, 'Campus escrow fee calculated correctly');

  // TEST 8: Order Tracking & Meetup
  console.log('\n--- 8. Order Tracking & Campus Meetup ---');
  const trackingOrder = await db.updateOrderStatus(
    newOrder.id,
    'ready_for_meetup',
    'Meetup scheduled at Central Library'
  );
  assert(trackingOrder.status === 'ready_for_meetup', 'Order state updated to READY_FOR_MEETUP');
  assert(
    trackingOrder.tracking_events?.some((e) => e.status === 'ready_for_meetup') || false,
    'Timeline event appended to tracking log'
  );

  const completedOrder = await db.updateOrderStatus(
    newOrder.id,
    'completed',
    'Physical exchange completed on campus'
  );
  assert(completedOrder.status === 'completed', 'Order marked as COMPLETED and escrow released');

  // TEST 9: Returns & Refunds
  console.log('\n--- 9. Returns & Refund Processing ---');
  const returnOrder = await db.requestReturn(newOrder.id, 'Calculator screen displays faint pixels.');
  assert(returnOrder.status === 'return_requested', 'Order status moved to RETURN_REQUESTED');

  const refundedOrder = await db.processReturnDecision(newOrder.id, true, 'Approved by campus desk');
  assert(refundedOrder.status === 'refunded', 'Refund processed and order status set to REFUNDED');

  // TEST 10: Flag Reports & Admin Moderation
  console.log('\n--- 10. Flag Reports & Admin Moderation ---');
  const report = await db.createReport({
    listing_id: 'prod-02',
    reporter_id: 'user-buyer',
    reporter_name: 'Alex Sharma',
    reason: 'Duplicate listing',
    details: 'This cycle was posted twice under different prices.',
  });
  assert(report.status === 'open', 'Report submitted with OPEN status');

  const updatedReport = await db.updateReportStatus(report.id, 'resolved', 'Duplicate removed');
  assert(updatedReport.status === 'resolved', 'Admin resolved flag report');

  const adminStats = await db.getAdminStats();
  assert(adminStats.totalUsers > 0 && adminStats.totalOrders > 0, 'Admin metrics aggregated accurately');

  console.log(`\n========================================`);
  console.log(`🏁 Test Summary: ${passed} Passed, ${failed} Failed`);
  console.log(`========================================\n`);

  if (failed > 0) {
    throw new Error(`${failed} tests failed`);
  }
}

// Auto-run if executed directly via node or test runner
runTestSuite().catch((err) => {
  console.error(err);
  process.exit(1);
});
