import Advertisement from "../models/advertisement.model.js";
import User from "../models/user.model.js";
import fs from "fs";
import path from "path";
import crypto from "crypto";

// PayHere verification function
const verifyPayHerePayment = (paymentData, merchantSecret) => {
  try {
    const {
      merchant_id,
      order_id,
      payhere_amount,
      payhere_currency,
      status_code,
      md5sig
    } = paymentData;

    // PayHere uses this specific format for MD5 signature
    const localMd5 = crypto
      .createHash('md5')
      .update(
        merchant_id +
        order_id +
        payhere_amount +
        payhere_currency +
        status_code +
        crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase()
      )
      .digest('hex')
      .toUpperCase();

    return localMd5 === md5sig;
  } catch (error) {
    console.error('Payment verification error:', error);
    return false;
  }
};


// Create Payment - FIXED FUNCTION
// Create Payment - Mobile App Version
// Create Payment - Mobile App with Minimal URLs
export const createPayment = async (req, res) => {
  try {
    const advertisementData = req.body;
    
    const merchantId = process.env.PAYHERE_MERCHANT_ID || "242358";
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;
    
    if (!merchantSecret) {
      return res.status(500).json({
        success: false,
        message: "Payment configuration error"
      });
    }

    const user = await User.findById(advertisementData.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const orderId = `AD_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const amount = "1.00";
    const currency = "LKR";
    
    // Create MD5 hash
    const md5Hash = crypto
      .createHash('md5')
      .update(
        merchantId +
        orderId +
        amount +
        currency +
        crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase()
      )
      .digest('hex')
      .toUpperCase();

    // For mobile apps - use VERY simple URLs or even empty
    const paymentData = {
      merchant_id: merchantId,
      return_url: "mobileapp://payment-success", // Custom URL scheme
      cancel_url: "mobileapp://payment-cancel",  // Custom URL scheme
      notify_url: "https://api.battiadds.com/ipn", // Use your actual domain if you have one
      order_id: orderId,
      items: `Advertisement: ${advertisementData.heading?.substring(0, 50) || 'Ad'}`,
      currency: currency,
      amount: amount,
      first_name: advertisementData.username?.split(' ')[0] || 'Customer',
      last_name: advertisementData.username?.split(' ')[1] || '',
      email: advertisementData.email || 'customer@example.com',
      phone: advertisementData.phone1 || '',
      address: advertisementData.address || 'Not provided',
      city: advertisementData.district || 'Colombo',
      country: "Sri Lanka",
      hash: md5Hash,
      custom_1: advertisementData.userId,
      custom_2: JSON.stringify(advertisementData)
    };

    // Save advertisement
    const pendingAd = new Advertisement({
      userId: advertisementData.userId,
      username: advertisementData.username,
      heading: advertisementData.heading,
      details: advertisementData.details,
      phone1: advertisementData.phone1,
      phone2: advertisementData.phone2,
      whatsapp: advertisementData.whatsapp,
      address: advertisementData.address,
      district: advertisementData.district,
      category: advertisementData.category,
      images: advertisementData.images || [],
      verifiedContact: user.mobile,
      orderId: orderId,
      paymentStatus: 'pending',
      status: 'pending_payment',
      amount: parseFloat(amount),
      currency: currency
    });
    
    await pendingAd.save();

    res.json({
      success: true,
      paymentData: paymentData,
      orderId: orderId,
      message: "Mobile payment initiated"
    });

  } catch (error) {
    console.error("Payment creation error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create payment",
      error: error.message
    });
  }
};
// Payment Success - NEW FUNCTION
export const paymentSuccess = (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>Payment Successful</title>
        <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
            .success { background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            .checkmark { color: #4CAF50; font-size: 48px; margin-bottom: 20px; }
        </style>
    </head>
    <body>
        <div class="success">
            <div class="checkmark">✓</div>
            <h1>Payment Successful!</h1>
            <p>Your advertisement will be activated shortly.</p>
            <p>You can close this window.</p>
        </div>
        <script>
            setTimeout(() => {
                if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage('payment_success');
                }
            }, 2000);
        </script>
    </body>
    </html>
  `);
};

// Payment Cancel - NEW FUNCTION
export const paymentCancel = (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>Payment Cancelled</title>
        <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
            .cancel { background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            .cross { color: #f44336; font-size: 48px; margin-bottom: 20px; }
        </style>
    </head>
    <body>
        <div class="cancel">
            <div class="cross">✕</div>
            <h1>Payment Cancelled</h1>
            <p>Your payment was cancelled. You can try again later.</p>
            <p>You can close this window.</p>
        </div>
        <script>
            setTimeout(() => {
                if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage('payment_cancelled');
                }
            }, 2000);
        </script>
    </body>
    </html>
  `);
};

// Verify PayHere payment and create advertisement
export const verifyPaymentAndCreateAd = async (req, res) => {
  try {
    const { paymentResponse, advertisementData } = req.body;

    // Verify PayHere payment
    const isPaymentValid = verifyPayHerePayment(
      paymentResponse, 
      process.env.PAYHERE_MERCHANT_SECRET
    );

    if (!isPaymentValid) {
      return res.status(400).json({
        success: false,
        message: "Payment verification failed"
      });
    }

    // Check if user exists
    const user = await User.findById(advertisementData.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Create new advertisement with payment details
    const newAd = new Advertisement({
      userId: advertisementData.userId,
      username: user.username,
      heading: advertisementData.heading,
      details: advertisementData.details,
      phone1: advertisementData.phone1,
      phone2: advertisementData.phone2,
      whatsapp: advertisementData.whatsapp,
      address: advertisementData.address,
      district: advertisementData.district,
      category: advertisementData.category,
      images: advertisementData.images,
      verifiedContact: user.mobile,
      status: 'approved', // Auto-approve after payment
      paymentStatus: 'paid',
      paymentMethod: 'payhere',
      paymentReference: paymentResponse.payment_id,
      amount: advertisementData.amount,
      currency: advertisementData.currency || 'LKR'
    });

    await newAd.save();

    res.status(201).json({
      success: true,
      message: "Advertisement created successfully",
      data: newAd
    });
  } catch (error) {
    console.error("Error creating advertisement after payment:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create advertisement",
      error: error.message
    });
  }
};

// PayHere IPN (Instant Payment Notification) handler
export const payHereIPN = async (req, res) => {
  try {
    const ipnData = req.body;
    
    console.log('📩 IPN Received:', ipnData);

    // Verify the IPN request
    const isIpnValid = verifyPayHerePayment(
      ipnData,
      process.env.PAYHERE_MERCHANT_SECRET
    );

    if (!isIpnValid) {
      console.error('❌ IPN verification failed');
      return res.status(400).send('IPN verification failed');
    }

    console.log('✅ IPN verification successful');

    // Find advertisement by order_id (NOT payment_id)
    const advertisement = await Advertisement.findOne({
      orderId: ipnData.order_id
    });

    if (!advertisement) {
      console.error('❌ Advertisement not found for order:', ipnData.order_id);
      return res.status(404).send('Advertisement not found');
    }

    console.log('📝 Processing payment for advertisement:', advertisement._id);

    // Update advertisement status based on payment
    switch (ipnData.status_code) {
      case '2': // Payment successful
        advertisement.paymentStatus = 'paid';
        advertisement.status = 'approved';
        advertisement.paidAt = new Date();
        advertisement.paymentId = ipnData.payment_id;
        console.log('✅ Payment successful');
        break;
        
      case '-1': // Payment canceled
        advertisement.paymentStatus = 'cancelled';
        advertisement.status = 'rejected';
        console.log('❌ Payment cancelled');
        break;
        
      case '-2': // Payment failed
        advertisement.paymentStatus = 'failed';
        advertisement.status = 'rejected';
        console.log('❌ Payment failed');
        break;
        
      case '0': // Payment pending
        advertisement.paymentStatus = 'pending';
        advertisement.status = 'pending_payment';
        console.log('⏳ Payment pending');
        break;
        
      default:
        console.log('❓ Unknown status code:', ipnData.status_code);
        advertisement.paymentStatus = 'unknown';
        break;
    }

    await advertisement.save();
    console.log('💾 Advertisement updated successfully');

    res.status(200).send('IPN processed successfully');
  } catch (error) {
    console.error('💥 IPN processing error:', error);
    res.status(500).send('IPN processing failed');
  }
};

// Get pending payment advertisements
export const getPendingPaymentAds = async (req, res) => {
  try {
    const { userId } = req.params;

    const ads = await Advertisement.find({
      userId,
      paymentStatus: { $in: ['pending', 'failed'] },
      status: 'pending_payment'
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: ads
    });
  } catch (error) {
    console.error("Error fetching pending payment ads:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch pending payment ads",
      error: error.message
    });
  }
};

// Submit new advertisement
export const submitAdvertisement = async (req, res) => {
    try {
        const { 
            userId,
            username,
            heading, 
            details, 
            phone1, 
            phone2, 
            whatsapp, 
            address, 
            district,
            category
        } = req.body;

        if (!userId) {
            return res.status(400).json({ 
                success: false, 
                message: "User ID is required" 
            });
        }
        
        // Get user info
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: "User not found" 
            });
        }

        // Process uploaded files
        const imagePaths = req.files?.map(file => 
            `/uploads/${file.filename}`
        ) || [];

        // Create new advertisement
        const newAd = new Advertisement({
            userId,
            username: user.username,
            heading,
            details,
            phone1,
            phone2,
            whatsapp,
            address,
            district,
            category,
            images: imagePaths,
            verifiedContact: user.mobile,
            status: 'pending'
        });

        await newAd.save();

        res.status(201).json({
            success: true,
            message: "Advertisement submitted successfully",
            data: newAd
        });
    } catch (error) {
        console.error("Error submitting advertisement:", error);
        
        // Clean up uploaded files if there was an error
        if (req.files && req.files.length > 0) {
            req.files.forEach(file => {
                try {
                    fs.unlinkSync(file.path);
                } catch (err) {
                    console.error("Error deleting uploaded file:", err);
                }
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to submit advertisement",
            error: error.message
        });
    }
};

// Get advertisements (with filtering options)
export const getAdvertisements = async (req, res) => {
    try {
        const { status, userId, category } = req.query;
        const filter = {};
        
        if (status) filter.status = status;
        if (userId) filter.userId = userId;
        if (category) filter.category = category;

        const ads = await Advertisement.find(filter)
            .sort({ postingDate: -1 })
            .populate('userId', 'username profilePicture');

        res.status(200).json({
            success: true,
            advertisements: ads,
            data: ads
        });
    } catch (error) {
        console.error("Error fetching advertisements:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch advertisements",
            error: error.message
        });
    }
};

// Update advertisement status (for admin)
export const updateAdvertisementStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, rejectionReason } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status value"
            });
        }

        const updateData = { status };
        if (status === 'rejected' && rejectionReason) {
            updateData.rejectionReason = rejectionReason;
        }

        const updatedAd = await Advertisement.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        );

        if (!updatedAd) {
            return res.status(404).json({
                success: false,
                message: "Advertisement not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Advertisement status updated",
            data: updatedAd
        });
    } catch (error) {
        console.error("Error updating advertisement status:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update advertisement status",
            error: error.message
        });
    }
};

// Update advertisement images
export const updateAdvertisementImages = async (req, res) => {
    try {
        const { id } = req.params;
        const { images } = req.body;

        if (!Array.isArray(images)) {
            return res.status(400).json({
                success: false,
                message: "Images must be an array"
            });
        }

        // Find the advertisement
        const advertisement = await Advertisement.findById(id);
        
        if (!advertisement) {
            return res.status(404).json({
                success: false,
                message: "Advertisement not found"
            });
        }

        // Get the current images
        const currentImages = advertisement.images;
        
        // Find images that have been removed
        const removedImages = currentImages.filter(img => !images.includes(img));
        
        // Remove files from the filesystem
        if (removedImages.length > 0) {
            const uploadDir = path.join(process.cwd(), 'Frontend');
            
            for (const img of removedImages) {
                try {
                    // Remove the leading slash if it exists
                    const relativePath = img.startsWith('/') ? img.substring(1) : img;
                    const filePath = path.join(uploadDir, relativePath);
                    
                    if (fs.existsSync(filePath)) {
                        fs.unlinkSync(filePath);
                        console.log(`Removed file: ${filePath}`);
                    }
                } catch (err) {
                    console.error(`Error removing file: ${img}`, err);
                    // Continue with other files even if one fails
                }
            }
        }
        
        // Update the advertisement with the new images array
        const updatedAd = await Advertisement.findByIdAndUpdate(
            id,
            { images },
            { new: true }
        );
        
        res.status(200).json({
            success: true,
            message: "Advertisement images updated successfully",
            data: updatedAd
        });
    } catch (error) {
        console.error("Error updating advertisement images:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update advertisement images",
            error: error.message
        });
    }
};

// Get approved advertisements with optional category filtering
export const getApprovedAdvertisements = async (req, res) => {
  try {
    const { category } = req.query;
    
    // Build filter object
    const filter = { status: 'approved' };
    if (category && category !== 'All') {
      filter.category = category;
    }

    // Get approved ads, sorted by posting date (newest first)
    const ads = await Advertisement.find(filter)
      .sort({ postingDate: -1 })
      .populate("userId", "username profilePicture");

    res.status(200).json({ 
      success: true, 
      data: ads 
    });
  } catch (error) {
    console.error("Error fetching approved ads:", error);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching approved ads", 
      error: error.message 
    });
  }
};

export const getAdvertisementById = async (req, res) => {
  try {
    const ad = await Advertisement.findById(req.params.id)
      .populate('userId', 'username profilePicture');

    if (!ad) {
      return res.status(404).json({ 
        success: false, 
        message: "Advertisement not found" 
      });
    }

    res.status(200).json({
      success: true,
      data: ad
    });
  } catch (error) {
    console.error("Error fetching ad:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};

// Increment advertisement views (dedicated function)
export const incrementAdvertisementViews = async (req, res) => {
  try {
    const { id } = req.params;
    
    const updatedAd = await Advertisement.findByIdAndUpdate(
      id,
      { $inc: { views: 1 } },
      { new: true }
    );

    if (!updatedAd) {
      return res.status(404).json({
        success: false,
        message: "Advertisement not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "View count incremented",
      data: updatedAd
    });
  } catch (error) {
    console.error("Error incrementing view count:", error);
    res.status(500).json({
      success: false,
      message: "Failed to increment view count",
      error: error.message
    });
  }
};