// controllers/digitalAdvertisement.controller.js
import DigitalAdvertisement from "../models/digitalAdvertisement.model.js";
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

// Upload image for digital advertisement
export const uploadDigitalImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No image uploaded"
      });
    }

    const imagePath = `/uploads/${req.file.filename}`;
    const imageUrl = `https://bc.battiads.com${imagePath}`;

    res.status(200).json({
      success: true,
      message: "Image uploaded successfully",
      data: {
        image: imageUrl
      }
    });
  } catch (error) {
    console.error("Error uploading digital image:", error);
    
    if (req.file) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (err) {
        console.error("Error deleting uploaded file:", err);
      }
    }

    res.status(500).json({
      success: false,
      message: "Failed to upload image",
      error: error.message
    });
  }
};

// Create Payment - Web Version for Digital Ads
export const createDigitalPayment = async (req, res) => {
  try {
    const digitalAdData = req.body;
    
    const merchantId = process.env.PAYHERE_MERCHANT_ID || "242358";
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;
    
    if (!merchantSecret) {
      return res.status(500).json({
        success: false,
        message: "Payment configuration error"
      });
    }

    const user = await User.findById(digitalAdData.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const orderId = `DIGITAL_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const amount = digitalAdData.amount ? digitalAdData.amount.toFixed(2) : "50.00";
    const currency = digitalAdData.currency || "LKR";
    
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

    // Use your VERIFIED domain battiads.com
    const paymentData = {
      merchant_id: merchantId,
      return_url: "https://bc.battiads.com/api/digitaladvertisements/payment-success",
      cancel_url: "https://bc.battiads.com/api/digitaladvertisements/payment-cancel",
      notify_url: "https://bc.battiads.com/api/digitaladvertisements/payhere-ipn",
      order_id: orderId,
      items: `Digital Ad: ${digitalAdData.groupName?.substring(0, 50) || 'Digital Ad'}`,
      currency: currency,
      amount: amount,
      first_name: digitalAdData.username?.split(' ')[0] || 'Customer',
      last_name: digitalAdData.username?.split(' ')[1] || '',
      email: digitalAdData.email || 'customer@example.com',
      phone: digitalAdData.whatsapp || '',
      address: "Digital Advertisement",
      city: "Online",
      country: "Sri Lanka",
      hash: md5Hash,
      custom_1: digitalAdData.userId,
      custom_2: JSON.stringify(digitalAdData)
    };

    // Save digital advertisement
    const pendingDigitalAd = new DigitalAdvertisement({
      userId: digitalAdData.userId,
      username: digitalAdData.username,
      groupName: digitalAdData.groupName,
      groupIntro: digitalAdData.groupIntro,
      groupLink: digitalAdData.groupLink,
      whatsapp: digitalAdData.whatsapp,
      image: digitalAdData.image,
      verifiedContact: user.mobile,
      orderId: orderId,
      paymentStatus: 'pending',
      status: 'pending_payment',
      amount: parseFloat(amount),
      currency: currency
    });
    
    await pendingDigitalAd.save();

    res.json({
      success: true,
      paymentData: paymentData,
      orderId: orderId,
      message: "Digital advertisement payment initiated successfully"
    });

  } catch (error) {
    console.error("Digital payment creation error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create digital advertisement payment",
      error: error.message
    });
  }
};

// Create Payment - Mobile App Version for Digital Ads
export const createDigitalMobilePayment = async (req, res) => {
  try {
    const digitalAdData = req.body;
    
    const merchantId = process.env.PAYHERE_MERCHANT_ID || "242358";
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET_MOBILE || process.env.PAYHERE_MERCHANT_SECRET;
    
    if (!merchantSecret) {
      return res.status(500).json({
        success: false,
        message: "Payment configuration error"
      });
    }

    const user = await User.findById(digitalAdData.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const orderId = `DIGITAL_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
     const amount = digitalAdData.amount ? digitalAdData.amount.toFixed(2) : "50.00";
    const currency = digitalAdData.currency || "LKR";
    
    // CORRECT Hash generation for ALL payment methods including bank transfer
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

    console.log("?? Generated Hash for Bank Transfer:", md5Hash);

    // Payment data optimized for BANK TRANSFER compatibility
    const paymentData = {
      merchant_id: merchantId,
      return_url: "https://bc.battiads.com/api/digitaladvertisements/payment-success",
      cancel_url: "https://bc.battiads.com/api/digitaladvertisements/payment-cancel", 
      notify_url: "https://bc.battiads.com/api/digitaladvertisements/payhere-ipn",
      order_id: orderId,
      items: `Digital Ad: ${digitalAdData.groupName?.substring(0, 50) || 'Digital Ad'}`,
      currency: currency,
      amount: amount,
      first_name: digitalAdData.username?.split(' ')[0] || 'Customer',
      last_name: digitalAdData.username?.split(' ')[1] || '',
      email: digitalAdData.email || 'customer@example.com',
      phone: digitalAdData.whatsapp || user.mobile || '0770000000',
      address: "Colombo",
      city: "Colombo",
      country: "Sri Lanka",
      hash: md5Hash,
      custom_1: digitalAdData.userId,
      custom_2: JSON.stringify({
        ...digitalAdData,
        isDigital: true,
        isMobile: true,
        payment_type: "bank_transfer"
      }),
      delivery_address: "Online Digital Advertisement",
      delivery_city: "Colombo",
      delivery_country: "Sri Lanka"
    };

    // Save digital advertisement
    const pendingDigitalAd = new DigitalAdvertisement({
      userId: digitalAdData.userId,
      username: digitalAdData.username,
      groupName: digitalAdData.groupName,
      groupIntro: digitalAdData.groupIntro,
      groupLink: digitalAdData.groupLink,
      whatsapp: digitalAdData.whatsapp,
      image: digitalAdData.image,
      verifiedContact: user.mobile,
      orderId: orderId,
      paymentStatus: 'pending',
      status: 'pending_payment',
      amount: parseFloat(amount),
      currency: currency,
      isMobile: true
    });
    
    await pendingDigitalAd.save();

    console.log("?? Bank transfer payment data prepared for order:", orderId);

    res.json({
      success: true,
      paymentData: paymentData,
      orderId: orderId,
      message: "Digital advertisement payment initiated"
    });

  } catch (error) {
    console.error("? Digital mobile payment creation error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create digital advertisement payment",
      error: error.message
    });
  }
};

// Verify PayHere payment and create digital advertisement
export const verifyDigitalPaymentAndCreateAd = async (req, res) => {
  try {
    const { paymentResponse, digitalAdData } = req.body;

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
    const user = await User.findById(digitalAdData.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Create new digital advertisement with payment details
    const newDigitalAd = new DigitalAdvertisement({
      userId: digitalAdData.userId,
      username: user.username,
      groupName: digitalAdData.groupName,
      groupIntro: digitalAdData.groupIntro,
      groupLink: digitalAdData.groupLink,
      whatsapp: digitalAdData.whatsapp,
      image: digitalAdData.image,
      verifiedContact: user.mobile,
      status: 'pending', // Auto-approve after payment
      paymentStatus: 'paid',
      paymentMethod: 'payhere',
      paymentReference: paymentResponse.payment_id,
      amount: digitalAdData.amount,
      currency: digitalAdData.currency || 'LKR'
    });

    await newDigitalAd.save();

    res.status(201).json({
      success: true,
      message: "Digital advertisement created successfully",
      data: newDigitalAd
    });
  } catch (error) {
    console.error("? Error creating digital advertisement after payment:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create digital advertisement",
      error: error.message
    });
  }
};

// Payment Success for Digital Ads - UPDATED for Mobile App
export const digitalPaymentSuccess = async (req, res) => {
  try {
    const { order_id, payment_id } = req.query;
    
    console.log('?? Digital Payment Success - Order ID:', order_id, 'Payment ID:', payment_id);

    // Find and update the digital advertisement
    if (order_id) {
      const digitalAd = await DigitalAdvertisement.findOne({ orderId: order_id });
      
      if (digitalAd) {
        // Update payment status
        digitalAd.paymentStatus = 'paid';
        digitalAd.paymentId = payment_id;
        digitalAd.paidAt = new Date();
        digitalAd.status = 'pending'; 
        
        await digitalAd.save();
        console.log('? Digital advertisement updated after successful payment:', digitalAd._id);
      } else {
        console.log('?? Digital advertisement not found for order:', order_id);
      }
    }

    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
          <title>Payment Successful</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
              * {
                  margin: 0;
                  padding: 0;
                  box-sizing: border-box;
              }
              body { 
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
                  text-align: center; 
                  padding: 40px 20px; 
                  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                  min-height: 100vh;
                  display: flex;
                  align-items: center;
                  justify-content: center;
              }
              .success { 
                  background: white; 
                  padding: 40px 30px; 
                  border-radius: 20px; 
                  box-shadow: 0 10px 30px rgba(0,0,0,0.2);
                  max-width: 400px;
                  width: 100%;
              }
              .checkmark { 
                  color: #4CAF50; 
                  font-size: 64px; 
                  margin-bottom: 20px;
                  animation: bounce 0.6s ease-in-out;
              }
              h1 {
                  color: #2d3748;
                  margin-bottom: 15px;
                  font-size: 24px;
              }
              p {
                  color: #718096;
                  margin-bottom: 10px;
                  line-height: 1.5;
              }
              .loading {
                  margin-top: 20px;
                  color: #a0aec0;
                  font-size: 14px;
              }
              @keyframes bounce {
                  0%, 20%, 60%, 100% { transform: translateY(0); }
                  40% { transform: translateY(-10px); }
                  80% { transform: translateY(-5px); }
              }
          </style>
      </head>
      <body>
          <div class="success">
              <div class="checkmark">?</div>
              <h1>Payment Successful!</h1>
              <p>Your digital advertisement will be live after Admin review</p>
              <p>Thank you for your payment!</p>
              <div class="loading" id="loadingText">Redirecting to app...</div>
          </div>
          <script>
              // Send message to React Native WebView
              function sendMessageToApp(message) {
                  if (window.ReactNativeWebView) {
                      window.ReactNativeWebView.postMessage(JSON.stringify(message));
                  }
              }

              // Send success message immediately
              sendMessageToApp({
                  type: 'payment_success',
                  order_id: '${order_id || ''}',
                  payment_id: '${payment_id || ''}',
                  message: 'Payment completed successfully'
              });

              // Also send message after delay for redundancy
              setTimeout(() => {
                  sendMessageToApp({
                      type: 'payment_complete',
                      action: 'navigate_home',
                      order_id: '${order_id || ''}'
                  });
              }, 1000);

              // Show countdown
              let countdown = 3;
              const loadingElement = document.getElementById('loadingText');
              
              const countdownInterval = setInterval(() => {
                  loadingElement.textContent = 'Redirecting to app in ' + countdown + '...';
                  countdown--;
                  
                  if (countdown < 0) {
                      clearInterval(countdownInterval);
                      // Final message before close
                      sendMessageToApp({
                          type: 'close_webview',
                          order_id: '${order_id || ''}'
                      });
                  }
              }, 1000);
          </script>
      </body>
      </html>
    `);
  } catch (error) {
    console.error('? Error in digital payment success:', error);
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
          <title>Payment Successful</title>
          <style>body { font-family: Arial; text-align: center; padding: 50px; }</style>
      </head>
      <body>
          <h1>Payment Successful!</h1>
          <p>Your digital advertisement will be activated shortly.</p>
          <script>
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'payment_success',
                message: 'Payment completed'
              }));
            }
          </script>
      </body>
      </html>
    `);
  }
};

// Payment Cancel for Digital Ads
export const digitalPaymentCancel = (req, res) => {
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
            <div class="cross">?</div>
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

// PayHere IPN handler for digital ads
export const payHereDigitalIPN = async (req, res) => {
  try {
    const ipnData = req.body;
    
    console.log('?? Digital IPN Received:', ipnData);

    const isIpnValid = verifyPayHerePayment(
      ipnData,
      process.env.PAYHERE_MERCHANT_SECRET
    );

    if (!isIpnValid) {
      console.error('? Digital IPN verification failed');
      return res.status(400).send('IPN verification failed');
    }

    console.log('? Digital IPN verification successful');

    const digitalAd = await DigitalAdvertisement.findOne({
      orderId: ipnData.order_id
    });

    if (!digitalAd) {
      console.error('? Digital advertisement not found for order:', ipnData.order_id);
      return res.status(404).send('Digital advertisement not found');
    }

    console.log('?? Processing payment for digital advertisement:', digitalAd._id);

    switch (ipnData.status_code) {
      case '2': // Payment successful
        digitalAd.paymentStatus = 'paid';
        digitalAd.status = 'approved';
        digitalAd.paidAt = new Date();
        digitalAd.paymentId = ipnData.payment_id;
        console.log('? Digital payment successful');
        break;
        
      case '-1': // Payment canceled
        digitalAd.paymentStatus = 'cancelled';
        digitalAd.status = 'rejected';
        console.log('? Digital payment cancelled');
        break;
        
      case '-2': // Payment failed
        digitalAd.paymentStatus = 'failed';
        digitalAd.status = 'rejected';
        console.log('? Digital payment failed');
        break;
        
      case '0': // Payment pending
        digitalAd.paymentStatus = 'pending';
        digitalAd.status = 'pending_payment';
        console.log('? Digital payment pending');
        break;
        
      default:
        console.log('?? Unknown digital status code:', ipnData.status_code);
        digitalAd.paymentStatus = 'unknown';
        break;
    }

    await digitalAd.save();
    console.log('?? Digital advertisement updated successfully');

    res.status(200).send('Digital IPN processed successfully');
  } catch (error) {
    console.error('?? Digital IPN processing error:', error);
    res.status(500).send('Digital IPN processing failed');
  }
};

// Get pending payment digital advertisements
export const getPendingPaymentDigitalAds = async (req, res) => {
  try {
    const { userId } = req.params;

    const ads = await DigitalAdvertisement.find({
      userId,
      paymentStatus: { $in: ['pending', 'failed'] },
      status: 'pending_payment'
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: ads
    });
  } catch (error) {
    console.error("? Error fetching pending payment digital ads:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch pending payment digital ads",
      error: error.message
    });
  }
};

// Submit new digital advertisement
export const submitDigitalAdvertisement = async (req, res) => {
    try {
        const { 
            userId,
            username,
            groupName, 
            groupIntro, 
            groupLink, 
            whatsapp
        } = req.body;

        if (!userId) {
            return res.status(400).json({ 
                success: false, 
                message: "User ID is required" 
            });
        }
        
        const user = await User.findById(userId);
        if (!user) {
            return res.status(400).json({ 
                success: false, 
                message: "User not found" 
            });
        }

        // Process uploaded file (single image)
        const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

        const newDigitalAd = new DigitalAdvertisement({
            userId,
            username: user.username,
            groupName,
            groupIntro,
            groupLink,
            whatsapp,
            image: imagePath,
            verifiedContact: user.mobile,
            status: 'pending_payment',
            paymentStatus: 'pending',
            amount: 50
        });

        await newDigitalAd.save();

        res.status(201).json({
            success: true,
            message: "Digital advertisement submitted successfully. Please complete payment.",
            data: newDigitalAd
        });
    } catch (error) {
        console.error("? Error submitting digital advertisement:", error);
        
        if (req.file) {
            try {
                fs.unlinkSync(req.file.path);
            } catch (err) {
                console.error("Error deleting uploaded file:", err);
            }
        }

        res.status(500).json({
            success: false,
            message: "Failed to submit digital advertisement",
            error: error.message
        });
    }
};

// Get digital advertisements
export const getDigitalAdvertisements = async (req, res) => {
    try {
        const { status, userId, paymentStatus } = req.query;
        
        // Build filter - exclude pending_payment status by default
        const filter = { 
            status: { $ne: 'pending_payment' } // Exclude pending_payment ads
        };
        
        // Add additional filters if provided
        if (status && status !== 'all') {
            if (status === 'pending_payment') {
                // Allow explicit request for pending_payment if needed
                filter.status = 'pending_payment';
            } else {
                filter.status = status;
            }
        }
        
        if (userId) filter.userId = userId;
        if (paymentStatus) filter.paymentStatus = paymentStatus;

        console.log('?? Fetching digital ads with filter:', filter);

        const ads = await DigitalAdvertisement.find(filter)
            .sort({ postingDate: -1 })
            .populate('userId', 'username profilePicture');

        console.log(`? Found ${ads.length} digital ads excluding pending_payment`);

        res.status(200).json({
            success: true,
            data: ads
        });
    } catch (error) {
        console.error("? Error fetching digital advertisements:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch digital advertisements",
            error: error.message
        });
    }
};

// Update digital advertisement status
// Update digital advertisement status
export const updateDigitalAdvertisementStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, rejectionReason, paymentStatus } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status value"
            });
        }

        const updateData = { 
            status,
            updatedAt: new Date()
        };
        
        if (status === 'rejected' && rejectionReason) {
            updateData.rejectionReason = rejectionReason;
        }
        
        // ? FIXED: Allow refund_required_manual payment status
        if (paymentStatus && ['refunded', 'refund_required_manual'].includes(paymentStatus)) {
            updateData.paymentStatus = paymentStatus;
        }

        const updatedAd = await DigitalAdvertisement.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!updatedAd) {
            return res.status(404).json({
                success: false,
                message: "Digital advertisement not found"
            });
        }

        console.log("? Digital advertisement status updated:", {
            id: updatedAd._id,
            status: updatedAd.status,
            paymentStatus: updatedAd.paymentStatus
        });

        res.status(200).json({
            success: true,
            message: "Digital advertisement status updated",
            data: updatedAd
        });
    } catch (error) {
        console.error("? Error updating digital advertisement status:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update digital advertisement status",
            error: error.message
        });
    }
};
// Get approved digital advertisements
export const getApprovedDigitalAdvertisements = async (req, res) => {
  try {
    const filter = { 
      status: 'approved',
      //paymentStatus: 'paid'
       isPublished: true
    };

    const ads = await DigitalAdvertisement.find(filter)
      .sort({ postingDate: -1 })
      .populate("userId", "username profilePicture");

    res.status(200).json({ 
      success: true, 
      data: ads 
    });
  } catch (error) {
    console.error("? Error fetching approved digital ads:", error);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching approved digital ads", 
      error: error.message 
    });
  }
};

export const getDigitalAdvertisementById = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if the ID is a valid MongoDB ObjectId
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ 
        success: false, 
        message: "Invalid advertisement ID format" 
      });
    }

    const ad = await DigitalAdvertisement.findById(id)
      .populate('userId', 'username profilePicture');

    if (!ad) {
      return res.status(404).json({ 
        success: false, 
        message: "Digital advertisement not found" 
      });
    }

    res.status(200).json({
      success: true,
      data: ad
    });
  } catch (error) {
    console.error("? Error fetching digital ad:", error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({ 
        success: false, 
        message: "Invalid advertisement ID" 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};

// Increment digital advertisement views
export const incrementDigitalAdvertisementViews = async (req, res) => {
  try {
    const { id } = req.params;
    
    const updatedAd = await DigitalAdvertisement.findByIdAndUpdate(
      id,
      { $inc: { views: 1 } },
      { new: true }
    );

    if (!updatedAd) {
      return res.status(404).json({
        success: false,
        message: "Digital advertisement not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "View count incremented",
      data: updatedAd
    });
  } catch (error) {
    console.error("? Error incrementing view count:", error);
    res.status(500).json({
      success: false,
      message: "Failed to increment view count",
      error: error.message
    });
  }
};

// Delete digital advertisement
export const deleteDigitalAdvertisement = async (req, res) => {
  try {
    const { id } = req.params;

    const digitalAd = await DigitalAdvertisement.findById(id);
    
    if (!digitalAd) {
      return res.status(404).json({
        success: false,
        message: "Digital advertisement not found"
      });
    }

    // Delete associated image file if exists
    if (digitalAd.image) {
      try {
        const filename = digitalAd.image.split('/').pop();
        const filePath = path.join(process.cwd(), 'uploads', filename);
        
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log(`Deleted digital ad image: ${filePath}`);
        }
      } catch (fileError) {
        console.error("Error deleting image file:", fileError);
        // Continue with deletion even if file deletion fails
      }
    }

    await DigitalAdvertisement.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Digital advertisement deleted successfully"
    });
  } catch (error) {
    console.error("? Error deleting digital advertisement:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete digital advertisement",
      error: error.message
    });
  }
};

// Toggle publish status for digital advertisement
export const toggleDigitalAdvertisementPublish = async (req, res) => {
    try {
        const { id } = req.params;
        const { isPublished } = req.body;

        console.log('?? Toggling digital ad publish status:', { id, isPublished });

        const updateData = {
            isPublished: isPublished,
            updatedAt: new Date()
        };

        // Set published timestamps
        if (isPublished) {
            updateData.publishedAt = new Date();
            updateData.lastPublishedAt = new Date();
        } else {
            // Keep the original publishedAt for history, but update lastPublishedAt
            updateData.lastPublishedAt = new Date();
        }

        const updatedAd = await DigitalAdvertisement.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!updatedAd) {
            return res.status(404).json({
                success: false,
                message: "Digital advertisement not found"
            });
        }

        console.log('? Digital advertisement publish status updated:', {
            id: updatedAd._id,
            isPublished: updatedAd.isPublished,
            publishedAt: updatedAd.publishedAt
        });

        res.status(200).json({
            success: true,
            message: `Digital advertisement ${isPublished ? 'published' : 'unpublished'} successfully`,
            data: updatedAd
        });
    } catch (error) {
        console.error("? Error toggling digital advertisement publish status:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update digital advertisement publish status",
            error: error.message
        });
    }
};

// Bulk publish/unpublish digital advertisements
export const bulkToggleDigitalPublish = async (req, res) => {
    try {
        const { adIds, isPublished } = req.body;

        console.log('?? Bulk toggling digital ad publish status:', { adIds, isPublished });

        if (!Array.isArray(adIds) || adIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Digital advertisement IDs array is required"
            });
        }

        const updateData = {
            isPublished: isPublished,
            updatedAt: new Date()
        };

        // Set published timestamps for bulk publish
        if (isPublished) {
            updateData.publishedAt = new Date();
            updateData.lastPublishedAt = new Date();
        } else {
            updateData.lastPublishedAt = new Date();
        }

        const result = await DigitalAdvertisement.updateMany(
            { _id: { $in: adIds } },
            updateData
        );

        console.log('? Bulk digital publish update result:', result);

        // Fetch updated ads to return
        const updatedAds = await DigitalAdvertisement.find({ _id: { $in: adIds } });

        res.status(200).json({
            success: true,
            message: `${updatedAds.length} digital advertisements ${isPublished ? 'published' : 'unpublished'} successfully`,
            data: updatedAds
        });
    } catch (error) {
        console.error("? Error in bulk digital publish/unpublish:", error);
        res.status(500).json({
            success: false,
            message: "Failed to bulk update digital advertisement publish status",
            error: error.message
        });
    }
};

// Get published digital advertisements (for public facing API)
export const getPublishedDigitalAdvertisements = async (req, res) => {
    try {
        const { limit = 20, page = 1 } = req.query;
        
        // Build filter object - only approved AND published digital ads
        const filter = { 
            status: 'approved',
            isPublished: true 
        };

        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        // Get published digital ads, sorted by publish date (newest first)
        const ads = await DigitalAdvertisement.find(filter)
            .sort({ lastPublishedAt: -1, postingDate: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .populate("userId", "username profilePicture");

        // Get total count for pagination
        const total = await DigitalAdvertisement.countDocuments(filter);

        res.status(200).json({ 
            success: true, 
            data: ads,
            pagination: {
                current: parseInt(page),
                total: Math.ceil(total / parseInt(limit)),
                totalAds: total
            }
        });
    } catch (error) {
        console.error("Error fetching published digital ads:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching published digital ads", 
            error: error.message 
        });
    }
};