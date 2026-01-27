// controllers/refund.controller.js
import Advertisement from "../models/advertisement.model.js";
import DigitalAdvertisement from "../models/digitalAdvertisement.model.js";

export const processRefund = async (req, res) => {
  try {
    const { advertisementId, paymentId, orderId, amount, reason, isDigital } = req.body;

    console.log("?? Processing refund request:", {
      advertisementId,
      paymentId,
      orderId,
      amount,
      reason,
      isDigital
    });

    if (!advertisementId) {
      return res.status(400).json({
        success: false,
        message: "Advertisement ID is required"
      });
    }

    // Find the advertisement
    let advertisement;
    if (isDigital) {
      advertisement = await DigitalAdvertisement.findById(advertisementId);
    } else {
      advertisement = await Advertisement.findById(advertisementId);
    }

    if (!advertisement) {
      return res.status(404).json({
        success: false,
        message: "Advertisement not found"
      });
    }

    console.log("?? Found advertisement:", {
      paymentStatus: advertisement.paymentStatus,
      status: advertisement.status,
      amount: advertisement.amount,
      paymentId: advertisement.paymentId
    });

    // Check if payment was actually made
    if (advertisement.paymentStatus !== 'paid') {
      return res.status(400).json({
        success: false,
        message: `Cannot refund - payment status is '${advertisement.paymentStatus}', not 'paid'`
      });
    }

    // ?? CRITICAL: Check if this is a bank transfer that's already been paid out
    // PayHere bank transfer payouts start with PAYFT and cannot be refunded via API
    if (advertisement.paymentId && advertisement.paymentId.startsWith('PAYFT')) {
      console.log("?? BANK TRANSFER DETECTED - Cannot process automatic refund");
      
      // Update status to indicate manual refund required
      const updateData = {
        status: 'rejected',
        rejectionReason: reason,
        paymentStatus: 'refund_required_manual', // Special status for manual refunds
        refundNote: `BANK TRANSFER - Manual refund required. Payment ID: ${advertisement.paymentId}`
      };

      if (isDigital) {
        await DigitalAdvertisement.findByIdAndUpdate(advertisementId, updateData);
      } else {
        await Advertisement.findByIdAndUpdate(advertisementId, updateData);
      }

      return res.status(200).json({
        success: true,
        message: "Bank transfer detected - manual refund required",
        data: {
          advertisementId,
          orderId: advertisement.orderId,
          amount: advertisement.amount,
          paymentId: advertisement.paymentId,
          refundStatus: 'manual_required',
          note: 'This was a bank transfer payment. Please process refund manually through your bank.'
        }
      });
    }

    // For regular payments (not bank transfers), process normal refund
    console.log("?? Processing refund for regular payment:", {
      orderId: advertisement.orderId,
      paymentId: advertisement.paymentId,
      amount: advertisement.amount
    });

    // Update the advertisement status
    const updateData = {
      paymentStatus: 'refunded',
      status: 'rejected',
      rejectionReason: reason,
      refundProcessedAt: new Date(),
      refundNote: 'Automatic refund processed'
    };

    if (isDigital) {
      await DigitalAdvertisement.findByIdAndUpdate(advertisementId, updateData);
    } else {
      await Advertisement.findByIdAndUpdate(advertisementId, updateData);
    }

    console.log("? Refund processed successfully");

    res.status(200).json({
      success: true,
      message: "Refund processed successfully",
      data: {
        advertisementId,
        orderId: advertisement.orderId,
        amount: advertisement.amount,
        refundStatus: 'completed'
      }
    });

  } catch (error) {
    console.error("? Refund processing error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to process refund",
      error: error.message
    });
  }
};