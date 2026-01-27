// utils/refundUtils.js
import crypto from "crypto";

export const processPayHereRefund = async (paymentId, amount, reason = "Advertisement rejected") => {
  try {
    const merchantId = process.env.PAYHERE_MERCHANT_ID || "242358";
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;

    if (!merchantSecret) {
      throw new Error("PayHere merchant secret not configured");
    }

    // PayHere refund API endpoint
    const refundUrl = "https://sandbox.payhere.lk/merchant/v1/payment/refund"; // Use live URL in production

    // Generate authorization header
    const authString = Buffer.from(`${merchantId}:${merchantSecret}`).toString('base64');

    const refundData = {
      payment_id: paymentId,
      amount: amount.toString(),
      reason: reason
    };

    const response = await fetch(refundUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${authString}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(refundData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Refund request failed");
    }

    const result = await response.json();
    
    return {
      success: true,
      refundId: result.refund_id,
      status: result.status,
      message: "Refund processed successfully"
    };

  } catch (error) {
    console.error("? PayHere refund error:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Alternative: Manual refund tracking (if PayHere API is not available)
export const createManualRefundRecord = async (advertisement, reason) => {
  // In a real implementation, you would save this to a refunds collection
  const refundRecord = {
    advertisementId: advertisement._id,
    orderId: advertisement.orderId,
    paymentId: advertisement.paymentId,
    amount: advertisement.amount,
    currency: advertisement.currency,
    reason: reason,
    refundDate: new Date(),
    status: 'processed',
    type: 'manual' // or 'api' if using PayHere API
  };

  console.log("?? Manual refund record created:", refundRecord);
  return refundRecord;
};