import { PaymentDetails } from '@/types/marketplace';

export interface InitiatePaymentParams {
  orderId: string;
  amount: number;
  upiId?: string;
  provider?: 'gpay' | 'phonepe' | 'paytm' | 'bhim' | 'custom_upi';
}

export interface PaymentResult {
  success: boolean;
  payment?: PaymentDetails;
  errorMessage?: string;
}

export interface RefundResult {
  success: boolean;
  refundRef?: string;
  amount: number;
  errorMessage?: string;
}

export interface PaymentService {
  initiatePayment(params: InitiatePaymentParams): Promise<PaymentResult>;
  verifyPayment(transactionRef: string): Promise<boolean>;
  refundPayment(orderId: string, amount: number, reason: string): Promise<RefundResult>;
}

export class MockPaymentService implements PaymentService {
  async initiatePayment(params: InitiatePaymentParams): Promise<PaymentResult> {
    // Simulate real UPI bank routing and gateway handshake
    await new Promise((resolve) => setTimeout(resolve, 800));

    const txnId = `UPI/${new Date().getFullYear()}/CMP${Math.floor(10000000 + Math.random() * 90000000)}`;
    const effectiveUpiId = params.upiId || `student@${params.provider || 'campusupi'}`;

    const payment: PaymentDetails = {
      id: `pay-${Date.now()}`,
      order_id: params.orderId,
      payment_method: 'UPI',
      upi_id: effectiveUpiId,
      transaction_ref: txnId,
      amount: params.amount,
      status: 'success',
      created_at: new Date().toISOString(),
    };

    return {
      success: true,
      payment,
    };
  }

  async verifyPayment(transactionRef: string): Promise<boolean> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return transactionRef.startsWith('UPI/');
  }

  async refundPayment(orderId: string, amount: number, _reason: string): Promise<RefundResult> {
    await new Promise((resolve) => setTimeout(resolve, 700));

    const refundRef = `REFUND/${new Date().getFullYear()}/REV${Math.floor(100000 + Math.random() * 900000)}`;

    return {
      success: true,
      refundRef,
      amount,
    };
  }
}

export const paymentService: PaymentService = new MockPaymentService();
