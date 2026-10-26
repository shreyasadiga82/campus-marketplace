import { AIVerificationResult, ProductCondition } from '@/types/marketplace';

export interface ListingAnalysisInput {
  title: string;
  description: string;
  categoryId: string;
  sellerPrice: number;
  originalPrice?: number;
  condition: ProductCondition;
  imageUris: string[];
}

export interface AIService {
  verifyListing(input: ListingAnalysisInput): Promise<AIVerificationResult>;
  suggestPrice(title: string, condition: ProductCondition, originalPrice?: number): Promise<number>;
}

export class MockAIService implements AIService {
  async suggestPrice(title: string, condition: ProductCondition, originalPrice?: number): Promise<number> {
    // If original price is provided, estimate based on condition depreciation
    if (originalPrice && originalPrice > 0) {
      let multiplier = 0.5;
      switch (condition) {
        case 'Brand New':
          multiplier = 0.8;
          break;
        case 'Like New':
          multiplier = 0.65;
          break;
        case 'Good':
          multiplier = 0.45;
          break;
        case 'Fair':
          multiplier = 0.3;
          break;
      }
      return Math.round((originalPrice * multiplier) / 10) * 10;
    }

    // Keyword heuristics
    const lower = title.toLowerCase();
    if (lower.includes('calculator') || lower.includes('casio')) return 850;
    if (lower.includes('cycle') || lower.includes('bicycle')) return 3800;
    if (lower.includes('clrs') || lower.includes('algorithms') || lower.includes('book')) return 600;
    if (lower.includes('kettle')) return 500;
    if (lower.includes('headphone') || lower.includes('sony')) return 1900;
    if (lower.includes('table') || lower.includes('chair')) return 1200;
    if (lower.includes('ipad') || lower.includes('laptop')) return 18000;
    if (lower.includes('racket') || lower.includes('badminton')) return 1500;
    if (lower.includes('drafter')) return 450;
    return 1000;
  }

  async verifyListing(input: ListingAnalysisInput): Promise<AIVerificationResult> {
    // Simulate real AI processing latency (600ms)
    await new Promise((resolve) => setTimeout(resolve, 600));

    const suggested = await this.suggestPrice(input.title, input.condition, input.originalPrice);
    const priceRatio = input.sellerPrice / (suggested || 1);

    let priceStatus: 'Reasonable' | 'High' | 'Low' = 'Reasonable';
    if (priceRatio > 1.35) {
      priceStatus = 'High';
    } else if (priceRatio < 0.65) {
      priceStatus = 'Low';
    }

    // Image quality heuristics: >=3 required
    const imageCount = input.imageUris.length;
    const imageQuality = imageCount >= 3 ? 'Good' : 'Acceptable';

    // Listing completeness: description length, meetup info
    const listingQuality =
      input.description.length >= 30 && input.title.length >= 8 ? 'Complete' : 'Needs Details';

    // Campus Security & Fraud screening
    const lowerContent = (input.title + ' ' + input.description).toLowerCase();
    const prohibitedKeywords = [
      'free gift',
      'crypto',
      'telegram',
      'whatsapp only',
      'urgent cash wire',
      'lottery',
      'exam leak',
      'test paper leak',
      'cheat device',
      'proxy attendance',
      'fake id',
      'vape',
      'alcohol',
      'drugs',
      'weapon',
      'firearm',
    ];
    const matchedTerm = prohibitedKeywords.find((word) => lowerContent.includes(word));
    const suspicious_flag = !!matchedTerm;

    return {
      id: `ai-${Date.now()}`,
      listing_id: '',
      suggested_price: suggested,
      price_status: priceStatus,
      image_quality: imageQuality,
      listing_quality: listingQuality,
      suspicious_flag,
      confidence_score: 0.96,
      remarks: suspicious_flag
        ? `Security Flag: Item content contains prohibited campus term "${matchedTerm}". Must be reviewed by moderator.`
        : `Verified: ${imageCount} clear photos verified. Suggested campus price ₹${suggested.toLocaleString()} is ${priceStatus.toLowerCase()}.`,
      created_at: new Date().toISOString(),
    };
  }
}

export const aiService: AIService = new MockAIService();
