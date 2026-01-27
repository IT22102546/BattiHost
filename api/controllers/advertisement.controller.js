import Advertisement from "../models/advertisement.model.js";
import User from "../models/user.model.js";
import wordpressPool from '../config/wordpressDB.js';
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

    // ? FIXED: Use your VERIFIED domain battiads.com
    const paymentData = {
      merchant_id: merchantId,
      return_url: "https://bc.battiads.com/api/payments/payment-success", // Use verified domain
      cancel_url: "https://bc.battiads.com/api/payments/payment-cancel",  // Use verified domain
      notify_url: "https://bc.battiads.com/api/advertisements/payhere-ipn",     // Use verified domain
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
      message: "Payment initiated successfully"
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
// Mobile-specific payment creation
// Mobile-specific payment creation with dynamic package pricing
// Mobile-specific payment creation with FIXED hash generation
export const createMobilePayment = async (req, res) => {
  let connection;
  try {
    const advertisementData = req.body;
    
    console.log('Ì†ΩÌ≥¶ Received advertisement data:', {
      userId: advertisementData.userId,
      heading: advertisementData.heading,
      amount: advertisementData.amount,
      packageType: advertisementData.packageType,
      imagesCount: advertisementData.images ? advertisementData.images.length : 0
    });

    const merchantId = process.env.PAYHERE_MERCHANT_ID || "242358";
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET_MOBILE || process.env.PAYHERE_MERCHANT_SECRET;
    
    if (!merchantSecret) {
      console.error('‚ùå Merchant secret not found');
      return res.status(500).json({
        success: false,
        message: "Mobile payment configuration error"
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
    
    // Use the amount from frontend, default to 50
    const amount = advertisementData.amount ? parseFloat(advertisementData.amount).toFixed(2) : "50.00";
    const currency = "LKR";
    
    console.log("Ì†ΩÌ≤∞ Final Payment Amount:", amount);
    console.log("Ì†ΩÌ¥ë Merchant ID:", merchantId);
    console.log("Ì†ΩÌ¥ë Using Secret:", merchantSecret ? "Found" : "Not Found");

    // ‚úÖ FIXED: Correct PayHere MD5 hash generation
    const md5sig = crypto
      .createHash('md5')
      .update(merchantSecret)
      .digest('hex')
      .toUpperCase();

    const hashString = merchantId + orderId + amount + currency + md5sig;
    const finalHash = crypto
      .createHash('md5')
      .update(hashString)
      .digest('hex')
      .toUpperCase();

    // Payment data
    const paymentData = {
      merchant_id: merchantId,
      return_url: "https://bc.battiads.com/api/advertisements/payment-success",
      cancel_url: "https://bc.battiads.com/api/advertisements/payment-cancel",
      notify_url: "https://bc.battiads.com/api/advertisements/payhere-ipn",
      order_id: orderId,
      items: `Advertisement: ${advertisementData.heading?.substring(0, 50) || 'Ad'}`,
      currency: currency,
      amount: amount,
      first_name: advertisementData.username?.split(' ')[0] || 'Customer',
      last_name: advertisementData.username?.split(' ')[1] || '',
      email: advertisementData.email || 'customer@example.com',
      phone: advertisementData.phone1 || user.mobile || '0770000000',
      address: advertisementData.address || "Colombo",
      city: "Colombo",
      country: "Sri Lanka",
      hash: finalHash,
      custom_1: advertisementData.userId,
      custom_2: JSON.stringify({
        ...advertisementData,
        isMobile: true,
        payment_type: "bank_transfer"
      })
    };

    // 1Ô∏è‚É£ Save to MongoDB first (for your main app)
    const pendingAd = new Advertisement({
      userId: advertisementData.userId,
      username: advertisementData.username,
      heading: advertisementData.heading,
      details: advertisementData.details,
      phone1: advertisementData.phone1,
      phone2: advertisementData.phone2,
      whatsapp: advertisementData.whatsapp,
      address: advertisementData.address,
      images: advertisementData.images || [],
      verifiedContact: user.mobile,
      orderId: orderId,
      paymentStatus: 'pending',
      status: 'pending_payment',
      amount: parseFloat(amount),
      currency: currency,
      isMobile: true,
      // Add WordPress post ID reference
      wpPostId: null // Will be updated after WordPress insertion
    });
    
    await pendingAd.save();
    console.log('‚úÖ Saved to MongoDB with ID:', pendingAd._id);

    // 2Ô∏è‚É£ Save to WordPress database
    try {
      connection = await wordpressPool.getConnection();
      
      // Generate slug from heading
      const slug = advertisementData.heading
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      
      const now = new Date();
      const nowGMT = new Date(now.getTime());
      
      // Create content for WordPress
      const content = `
        <h2>${advertisementData.heading}</h2>
        <p><strong>Details:</strong> ${advertisementData.details}</p>
        <p><strong>Contact:</strong> ${advertisementData.phone1}</p>
        <p><strong>WhatsApp:</strong> ${advertisementData.whatsapp || 'Not provided'}</p>
        <p><strong>Address:</strong> ${advertisementData.address}</p>
        <p><strong>Package:</strong> ${advertisementData.packageName || 'Regular'}</p>
        <p><strong>Price:</strong> LKR ${amount}</p>
        ${advertisementData.images && advertisementData.images.length > 0 ? 
          `<p><strong>Images:</strong><br>${advertisementData.images.map(img => 
            `<img src="${img}" alt="Advertisement image" style="max-width: 300px; margin: 5px;">`
          ).join('')}</p>` : ''
        }
        <p><em>Submitted via BattiAds Mobile App</em></p>
      `;

      // Insert into wp_posts table
      const [wpResult] = await connection.execute(
        `INSERT INTO UJyed_posts (
          post_author, 
          post_date, 
          post_date_gmt, 
          post_content, 
          post_title, 
          post_excerpt, 
          post_status, 
          comment_status, 
          ping_status, 
          post_name, 
          post_modified, 
          post_modified_gmt, 
          post_parent, 
          menu_order, 
          post_type, 
          post_mime_type, 
          comment_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          1, // post_author (default admin user ID)
          now, // post_date
          nowGMT, // post_date_gmt
          content, // post_content
          advertisementData.heading, // post_title
          advertisementData.details.substring(0, 200), // post_excerpt (first 200 chars)
          'pending', // post_status (pending for review)
          'closed', // comment_status
          'closed', // ping_status
          slug, // post_name (slug)
          now, // post_modified
          nowGMT, // post_modified_gmt
          0, // post_parent
          0, // menu_order
          'post', // post_type (or 'advertisement' if you have custom post type)
          '', // post_mime_type
          0 // comment_count
        ]
      );

      const wpPostId = wpResult.insertId;
      console.log('‚úÖ Saved to WordPress with Post ID:', wpPostId);

      // 3Ô∏è‚É£ Update MongoDB record with WordPress post ID
      pendingAd.wpPostId = wpPostId;
      await pendingAd.save();

      // 4Ô∏è‚É£ Save to wp_postmeta for additional fields
      const metaQueries = [
        ['phone1', advertisementData.phone1],
        ['phone2', advertisementData.phone2 || ''],
        ['whatsapp', advertisementData.whatsapp || ''],
        ['address', advertisementData.address],
        ['package_type', advertisementData.packageType || 'regular'],
        ['package_name', advertisementData.packageName || 'Regular'],
        ['amount', amount],
        ['user_id', advertisementData.userId],
        ['order_id', orderId],
        ['payment_status', 'pending'],
        ['source', 'mobile_app']
      ];

      for (const [metaKey, metaValue] of metaQueries) {
        await connection.execute(
          `INSERT INTO UJyed_postmeta (post_id, meta_key, meta_value) VALUES (?, ?, ?)`,
          [wpPostId, metaKey, metaValue]
        );
      }

      console.log('‚úÖ WordPress metadata saved successfully');

      res.json({
        success: true,
        paymentData: paymentData,
        orderId: orderId,
        message: `Payment initiated for LKR ${amount}`,
        amount: amount,
        wpPostId: wpPostId,
        mongoAdId: pendingAd._id
      });

    } catch (wpError) {
      console.error('‚ùå WordPress database error:', wpError);
      
      // Even if WordPress fails, continue with payment process
      // The ad is already saved in MongoDB
      res.json({
        success: true,
        paymentData: paymentData,
        orderId: orderId,
        message: `Payment initiated for LKR ${amount} (Note: WordPress sync failed)`,
        amount: amount,
        mongoAdId: pendingAd._id,
        warning: 'WordPress sync failed but advertisement saved in main database'
      });
    } finally {
      if (connection) connection.release();
    }

  } catch (error) {
    console.error("‚ùå Mobile payment creation error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create payment",
      error: error.message
    });
  }
};

// Payment Success - NEW FUNCTION
// Payment Success - UPDATED for Mobile App
export const paymentSuccess = async (req, res) => {
  try {
    const { order_id, payment_id } = req.query;
    
    console.log('?? Payment Success - Order ID:', order_id, 'Payment ID:', payment_id);

    // Find and update the advertisement - ENHANCED UPDATE
    if (order_id) {
      const advertisement = await Advertisement.findOne({ orderId: order_id });
      
      if (advertisement) {
        // Update payment status - MORE COMPREHENSIVE UPDATE
        advertisement.paymentStatus = 'paid';
        advertisement.paymentId = payment_id;
        advertisement.paidAt = new Date();
        advertisement.status = 'pending'; // Set to pending for admin review
        advertisement.paymentMethod = 'payhere';
        
        await advertisement.save();
        console.log('? Advertisement updated after successful payment:', advertisement._id);
        
        // Log the updated state for verification
        console.log('?? Updated ad state:', {
          paymentStatus: advertisement.paymentStatus,
          status: advertisement.status,
          paymentId: advertisement.paymentId,
          paidAt: advertisement.paidAt
        });
      } else {
        console.log('?? Advertisement not found for order:', order_id);
      }
    }

    // Rest of your success HTML response remains the same...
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
              <p>Your advertisement will be live after Admin review</p>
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
    console.error('? Error in payment success:', error);
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
          <title>Payment Successful</title>
          <style>body { font-family: Arial; text-align: center; padding: 50px; }</style>
      </head>
      <body>
          <h1>Payment Successful!</h1>
          <p>Your advertisement will be activated shortly.</p>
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
            <div class="cross">‚úï</div>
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
      images: advertisementData.images,
      verifiedContact: user.mobile,
      status: 'pending', // Auto-approve after payment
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
  let connection;
  try {
    const ipnData = req.body;
    
    console.log('?? IPN Received:', ipnData);

    // Verify the IPN request
    const isIpnValid = verifyPayHerePayment(
      ipnData,
      process.env.PAYHERE_MERCHANT_SECRET
    );

    if (!isIpnValid) {
      console.error('? IPN verification failed');
      return res.status(400).send('IPN verification failed');
    }

    console.log('? IPN verification successful');

    // Find advertisement by order_id
    const advertisement = await Advertisement.findOne({
      orderId: ipnData.order_id
    });

    if (!advertisement) {
      console.error('? Advertisement not found for order:', ipnData.order_id);
      return res.status(404).send('Advertisement not found');
    }

    console.log('?? Processing payment for advertisement:', advertisement._id);

    let wpStatus = 'pending';
    
    // Update advertisement status based on payment
    switch (ipnData.status_code) {
      case '2': // Payment successful
        advertisement.paymentStatus = 'paid';
        advertisement.status = 'pending'; // For admin review
        advertisement.paidAt = new Date();
        advertisement.paymentId = ipnData.payment_id;
        advertisement.paymentMethod = 'payhere';
        wpStatus = 'pending'; // Keep as pending in WordPress for admin review
        console.log('? Payment successful');
        break;
        
      case '-1': // Payment canceled
        advertisement.paymentStatus = 'cancelled';
        advertisement.status = 'pending_payment';
        wpStatus = 'draft';
        console.log('? Payment cancelled');
        break;
        
      case '-2': // Payment failed
        advertisement.paymentStatus = 'failed';
        advertisement.status = 'pending_payment';
        wpStatus = 'draft';
        console.log('? Payment failed');
        break;
        
      case '0': // Payment pending
        advertisement.paymentStatus = 'pending';
        advertisement.status = 'pending_payment';
        wpStatus = 'draft';
        console.log('? Payment pending');
        break;
        
      default:
        console.log('?? Unknown status code:', ipnData.status_code);
        advertisement.paymentStatus = 'unknown';
        wpStatus = 'draft';
        break;
    }

    await advertisement.save();
    console.log('?? Advertisement updated successfully');

    // Sync status to WordPress if wpPostId exists
    if (advertisement.wpPostId) {
      try {
        connection = await wordpressPool.getConnection();
        
        await connection.execute(
          `UPDATE UJyed_posts SET post_status = ? WHERE ID = ?`,
          [wpStatus, advertisement.wpPostId]
        );

        // Update payment status in postmeta
        await connection.execute(
          `UPDATE UJyed_postmeta SET meta_value = ? WHERE post_id = ? AND meta_key = 'payment_status'`,
          [advertisement.paymentStatus, advertisement.wpPostId]
        );

        if (ipnData.status_code === '2') {
          // Add payment ID to postmeta
          await connection.execute(
            `INSERT INTO UJyed_postmeta (post_id, meta_key, meta_value) VALUES (?, ?, ?) 
             ON DUPLICATE KEY UPDATE meta_value = ?`,
            [advertisement.wpPostId, 'payment_id', ipnData.payment_id, ipnData.payment_id]
          );
        }

        console.log('‚úÖ WordPress status updated to:', wpStatus);
      } catch (wpError) {
        console.error('‚ùå WordPress sync error:', wpError);
        // Don't fail the IPN response, just log the error
      } finally {
        if (connection) connection.release();
      }
    }

    res.status(200).send('IPN processed successfully');
  } catch (error) {
    console.error('?? IPN processing error:', error);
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
// Get advertisements (with filtering options) - UPDATED to exclude pending_payment
export const getAdvertisements = async (req, res) => {
    try {
        const { status, userId, category } = req.query;
        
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
        if (category) filter.category = category;

        console.log('Ì†ΩÌ¥ç Fetching ads with filter:', filter);

        const ads = await Advertisement.find(filter)
            .sort({ postingDate: -1 })
            .populate('userId', 'username profilePicture');

        console.log(`‚úÖ Found ${ads.length} ads excluding pending_payment`);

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
// Update advertisement status (for admin)
// Update advertisement status (for admin) with WordPress sync
export const updateAdvertisementStatus = async (req, res) => {
    let connection;
    try {
        const { id } = req.params;
        const { status, rejectionReason, paymentStatus } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status value"
            });
        }

        const advertisement = await Advertisement.findById(id);
        if (!advertisement) {
            return res.status(404).json({
                success: false,
                message: "Advertisement not found"
            });
        }

        const updateData = { 
            status,
            updatedAt: new Date()
        };
        
        if (status === 'rejected' && rejectionReason) {
            updateData.rejectionReason = rejectionReason;
        }
        
        // ‚úÖ FIXED: Allow refund_required_manual payment status
        if (paymentStatus && ['refunded', 'refund_required_manual'].includes(paymentStatus)) {
            updateData.paymentStatus = paymentStatus;
        }

        // Update isPublished based on status
        if (status === 'approved') {
            updateData.isPublished = true;
            updateData.publishedAt = new Date();
        } else if (status === 'rejected') {
            updateData.isPublished = false;
        }

        const updatedAd = await Advertisement.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!updatedAd) {
            return res.status(404).json({
                success: false,
                message: "Advertisement not found"
            });
        }

        console.log("‚úÖ Advertisement status updated:", {
            id: updatedAd._id,
            status: updatedAd.status,
            paymentStatus: updatedAd.paymentStatus,
            isPublished: updatedAd.isPublished
        });

        // ‚úÖ Sync with WordPress if wpPostId exists
        if (updatedAd.wpPostId) {
            try {
                connection = await wordpressPool.getConnection();
                
                // Update WordPress post status
                let wpStatus;
                if (status === 'approved') {
                    wpStatus = 'publish';
                } else if (status === 'rejected') {
                    wpStatus = 'draft'; // or 'private' depending on your needs
                }
                
                if (wpStatus) {
                    await connection.execute(
                        `UPDATE UJyed_posts SET post_status = ? WHERE ID = ?`,
                        [wpStatus, updatedAd.wpPostId]
                    );

                    // Update status in postmeta
                    await connection.execute(
                        `UPDATE UJyed_postmeta SET meta_value = ? WHERE post_id = ? AND meta_key = 'status'`,
                        [status, updatedAd.wpPostId]
                    );

                    // Update is_published in postmeta
                    await connection.execute(
                        `UPDATE UJyed_postmeta SET meta_value = ? WHERE post_id = ? AND meta_key = 'is_published'`,
                        [status === 'approved' ? '1' : '0', updatedAd.wpPostId]
                    );

                    // Update rejection reason if exists
                    if (status === 'rejected' && rejectionReason) {
                        await connection.execute(
                            `INSERT INTO UJyed_postmeta (post_id, meta_key, meta_value) 
                             VALUES (?, 'rejection_reason', ?) 
                             ON DUPLICATE KEY UPDATE meta_value = ?`,
                            [updatedAd.wpPostId, rejectionReason, rejectionReason]
                        );
                    }

                    console.log('‚úÖ WordPress post status updated to:', wpStatus);
                }
            } catch (wpError) {
                console.error('‚ùå WordPress sync error:', wpError);
                // Don't fail the request, just log the error
            } finally {
                if (connection) connection.release();
            }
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
 const filter = { 
      status: 'approved',
      isPublished: true  // ‚úÖ ADD THIS LINE - Only show published ads
    };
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
// Upload images only
export const uploadImages = async (req, res) => {
  try {
    // Process uploaded files
    const imagePaths = req.files?.map(file => 
      `/uploads/${file.filename}`
    ) || [];

    // Return full URLs for the uploaded images
    const imageUrls = imagePaths.map(path => 
      `https://bc.battiads.com${path}`
    );

    res.status(200).json({
      success: true,
      message: "Images uploaded successfully",
      data: {
        images: imageUrls
      }
    });
  } catch (error) {
    console.error("Error uploading images:", error);
    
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
      message: "Failed to upload images",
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

export const updateAdvertisementDistrictCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { district, category } = req.body;

        console.log('Ì†ΩÌ¥ß Updating ad district/category:', { id, district, category });

        if (!district || !category) {
            return res.status(400).json({
                success: false,
                message: "District and category are required"
            });
        }

        // Validate district
        const validDistricts = [
            "Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo",
            "Galle", "Gampaha", "Hambantota", "Jaffna", "Kalutara",
            "Kandy", "Kegalle", "Kilinochchi", "Kurunegala", "Mannar",
            "Matale", "Matara", "Moneragala", "Mullaitivu", "Nuwara Eliya",
            "Polonnaruwa", "Puttalam", "Ratnapura", "Trincomalee", "Vavuniya"
        ];

        if (!validDistricts.includes(district)) {
            return res.status(400).json({
                success: false,
                message: "Invalid district provided"
            });
        }

        // Validate category
        const validCategories = [
            'Land Sale', 'House Sale', 'Vacancies', 'Baby Staff', 'Business Ads',
            'Rent', 'Service', 'Courses', 'Vehicles', 'Electronics', 'Clothes',
            'Other', 'Health & Beauty', 'Shop Sale', 'Food & Events'
        ];

        if (!validCategories.includes(category)) {
            return res.status(400).json({
                success: false,
                message: "Invalid category provided"
            });
        }

        const updatedAd = await Advertisement.findByIdAndUpdate(
            id,
            { 
                district, 
                category,
                updatedAt: new Date()
            },
            { new: true, runValidators: true }
        );

        if (!updatedAd) {
            return res.status(404).json({
                success: false,
                message: "Advertisement not found"
            });
        }

        console.log('‚úÖ Advertisement district/category updated successfully:', updatedAd._id);

        res.status(200).json({
            success: true,
            message: "Advertisement district and category updated successfully",
            data: updatedAd
        });
    } catch (error) {
        console.error("‚ùå Error updating advertisement district/category:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update advertisement district and category",
            error: error.message
        });
    }
};


// Delete advertisement
export const deleteAdvertisement = async (req, res) => {
  try {
    const { id } = req.params;

    const advertisement = await Advertisement.findById(id);
    
    if (!advertisement) {
      return res.status(404).json({
        success: false,
        message: "Advertisement not found"
      });
    }

    // Delete associated image files
    if (advertisement.images && advertisement.images.length > 0) {
      advertisement.images.forEach(imagePath => {
        try {
          const filename = imagePath.split('/').pop();
          const filePath = path.join(process.cwd(), 'uploads', filename);
          
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`Deleted ad image: ${filePath}`);
          }
        } catch (fileError) {
          console.error("Error deleting image file:", fileError);
          // Continue with deletion even if file deletion fails
        }
      });
    }

    await Advertisement.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Advertisement deleted successfully"
    });
  } catch (error) {
    console.error("‚ùå Error deleting advertisement:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete advertisement",
      error: error.message
    });
  }
};

export const getAdvertisementStats = async (req, res) => {
  try {
    // Count advertisements by status
    const pendingCount = await Advertisement.countDocuments({ status: 'pending' });
    const approvedCount = await Advertisement.countDocuments({ status: 'approved' });
    const rejectedCount = await Advertisement.countDocuments({ status: 'rejected' });
    
    // Get today's date range (from start of day to now)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    // Count ads added today by status
    const approvedToday = await Advertisement.countDocuments({
      status: 'approved',
      updatedAt: { $gte: todayStart }
    });
    
    const rejectedLast30Days = await Advertisement.countDocuments({
      status: 'rejected',
      updatedAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    });
    
    // Count high priority pending ads (you can adjust criteria)
    const highPriorityPending = await Advertisement.countDocuments({
      status: 'pending',
      postingDate: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Ads pending for less than 24 hours
    });

    res.status(200).json({
      success: true,
      stats: {
        pending: {
          total: pendingCount,
          highPriority: highPriorityPending
        },
        approved: {
          total: approvedCount,
          addedToday: approvedToday
        },
        rejected: {
          total: rejectedCount,
          last30Days: rejectedLast30Days
        }
      }
    });
  } catch (error) {
    console.error("Error fetching advertisement statistics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch advertisement statistics",
      error: error.message
    });
  }
};

// Get recent activities for dashboard
export const getRecentActivities = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    
    // Get recent ads with status changes
    const recentAds = await Advertisement.find({
      status: { $in: ['approved', 'rejected'] }
    })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .populate('userId', 'username')
    .select('heading status updatedAt rejectionReason');

    // Format activities
    const activities = recentAds.map(ad => {
      let activityType = '';
      let message = '';
      
      if (ad.status === 'approved') {
        activityType = 'approved';
        message = `Ad '${ad.heading}' has been approved`;
      } else if (ad.status === 'rejected') {
        activityType = 'rejected';
        message = `Ad '${ad.heading}' has been rejected`;
      }

      return {
        id: ad._id,
        type: activityType,
        message: message,
        username: ad.userId?.username || 'Unknown User',
        timestamp: ad.updatedAt,
        adHeading: ad.heading
      };
    });

    res.status(200).json({
      success: true,
      activities: activities
    });
  } catch (error) {
    console.error("Error fetching recent activities:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch recent activities",
      error: error.message
    });
  }
};

// Get ad type statistics (Regular vs Digital Ads)
export const getAdTypeStats = async (req, res) => {
  try {
    // Count regular advertisements (from Advertisement model)
    const regularAdsCount = await Advertisement.countDocuments();
    
    // Import DigitalAdvertisement model dynamically
    const DigitalAdvertisement = (await import('../models/digitalAdvertisement.model.js')).default;
    
    // Count digital advertisements (from DigitalAdvertisement model)
    const digitalAdsCount = await DigitalAdvertisement.countDocuments();
    
    // Debug logging
    console.log('=== Ad Type Stats Debug ===');
    console.log('Regular Ads Count:', regularAdsCount);
    console.log('Digital Ads Count:', digitalAdsCount);
    console.log('========================');
    
    // Calculate total and percentages
    const totalAds = regularAdsCount + digitalAdsCount;
    const regularPercentage = totalAds > 0 ? Math.round((regularAdsCount / totalAds) * 100) : 0;
    const digitalPercentage = totalAds > 0 ? Math.round((digitalAdsCount / totalAds) * 100) : 0;

    res.status(200).json({
      success: true,
      stats: {
        regular: {
          count: regularAdsCount,
          percentage: regularPercentage
        },
        digital: {
          count: digitalAdsCount,
          percentage: digitalPercentage
        },
        total: totalAds
      }
    });
  } catch (error) {
    console.error("Error fetching ad type statistics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch ad type statistics",
      error: error.message
    });
  }
};

// Toggle publish status for advertisement
// Toggle publish status for advertisement with WordPress sync
export const toggleAdvertisementPublish = async (req, res) => {
    let connection;
    try {
        const { id } = req.params;
        const { isPublished } = req.body;

        console.log('Ì†ΩÌ¥ß Toggling publish status with WordPress sync:', { id, isPublished });

        const advertisement = await Advertisement.findById(id);
        
        if (!advertisement) {
            return res.status(404).json({
                success: false,
                message: "Advertisement not found"
            });
        }

        const updateData = {
            isPublished: isPublished,
            updatedAt: new Date()
        };

        // Set published timestamps
        if (isPublished) {
            updateData.publishedAt = new Date();
            updateData.lastPublishedAt = new Date();
            updateData.status = 'approved'; // Ensure status is approved when publishing
        } else {
            // Keep the original publishedAt for history, but update lastPublishedAt
            updateData.lastPublishedAt = new Date();
        }

        // Update MongoDB
        const updatedAd = await Advertisement.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        console.log('‚úÖ MongoDB publish status updated:', {
            id: updatedAd._id,
            isPublished: updatedAd.isPublished,
            status: updatedAd.status
        });

        // ‚úÖ Sync with WordPress if wpPostId exists
        if (updatedAd.wpPostId) {
            try {
                connection = await wordpressPool.getConnection();
                
                // Update WordPress post status
                const wpStatus = isPublished ? 'publish' : 'pending';
                
                await connection.execute(
                    `UPDATE UJyed_posts SET post_status = ? WHERE ID = ?`,
                    [wpStatus, updatedAd.wpPostId]
                );

                // Update isPublished in postmeta
                await connection.execute(
                    `UPDATE UJyed_postmeta SET meta_value = ? WHERE post_id = ? AND meta_key = 'is_published'`,
                    [isPublished ? '1' : '0', updatedAd.wpPostId]
                );

                // Insert if not exists
                await connection.execute(
                    `INSERT IGNORE INTO UJyed_postmeta (post_id, meta_key, meta_value) VALUES (?, 'is_published', ?)`,
                    [updatedAd.wpPostId, isPublished ? '1' : '0']
                );

                console.log('‚úÖ WordPress post status updated to:', wpStatus, 'for post ID:', updatedAd.wpPostId);
            } catch (wpError) {
                console.error('‚ùå WordPress sync error:', wpError);
                // Don't fail the request, just log the error
            } finally {
                if (connection) connection.release();
            }
        } else {
            console.log('‚ö†Ô∏è No WordPress post ID found for ad:', updatedAd._id);
        }

        res.status(200).json({
            success: true,
            message: `Advertisement ${isPublished ? 'published' : 'unpublished'} successfully`,
            data: updatedAd
        });
    } catch (error) {
        console.error("‚ùå Error toggling advertisement publish status:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update advertisement publish status",
            error: error.message
        });
    }
};

// Edit advertisement with WordPress sync
export const editAdvertisement = async (req, res) => {
    let connection;
    try {
        const { id } = req.params;
        const updateData = req.body;

        console.log('Ì†ΩÌ¥ß Editing advertisement with WordPress sync:', { id, updateData });

        // Find existing advertisement
        const existingAd = await Advertisement.findById(id);
        
        if (!existingAd) {
            return res.status(404).json({
                success: false,
                message: "Advertisement not found"
            });
        }

        // Update MongoDB
        const updatedAd = await Advertisement.findByIdAndUpdate(
            id,
            { ...updateData, updatedAt: new Date() },
            { new: true, runValidators: true }
        );

        console.log('‚úÖ MongoDB advertisement updated:', updatedAd._id);

        // ‚úÖ Sync with WordPress if wpPostId exists
        if (updatedAd.wpPostId) {
            try {
                connection = await wordpressPool.getConnection();
                
                // Update WordPress post content
                const content = `
                    <h2>${updatedAd.heading}</h2>
                    <p><strong>Details:</strong> ${updatedAd.details}</p>
                    <p><strong>Contact:</strong> ${updatedAd.phone1}</p>
                    <p><strong>WhatsApp:</strong> ${updatedAd.whatsapp || 'Not provided'}</p>
                    <p><strong>Address:</strong> ${updatedAd.address}</p>
                    ${updatedAd.images && updatedAd.images.length > 0 ? 
                        `<p><strong>Images:</strong><br>${updatedAd.images.map(img => 
                            `<img src="${img}" alt="Advertisement image" style="max-width: 300px; margin: 5px;">`
                        ).join('')}</p>` : ''
                    }
                    <p><em>Updated via BattiAds Admin Panel</em></p>
                `;

                // Update post title and content
                await connection.execute(
                    `UPDATE UJyed_posts SET 
                        post_title = ?, 
                        post_content = ?, 
                        post_excerpt = ?,
                        post_modified = NOW(),
                        post_modified_gmt = UTC_TIMESTAMP()
                     WHERE ID = ?`,
                    [
                        updatedAd.heading,
                        content,
                        updatedAd.details.substring(0, 200),
                        updatedAd.wpPostId
                    ]
                );

                // Update metadata
                const metaUpdates = [
                    ['phone1', updatedAd.phone1 || ''],
                    ['phone2', updatedAd.phone2 || ''],
                    ['whatsapp', updatedAd.whatsapp || ''],
                    ['address', updatedAd.address || ''],
                    ['category', updatedAd.category || ''],
                    ['district', updatedAd.district || ''],
                    ['status', updatedAd.status || ''],
                    ['payment_status', updatedAd.paymentStatus || ''],
                    ['is_published', updatedAd.isPublished ? '1' : '0']
                ];

                for (const [metaKey, metaValue] of metaUpdates) {
                    await connection.execute(
                        `INSERT INTO UJyed_postmeta (post_id, meta_key, meta_value) 
                         VALUES (?, ?, ?) 
                         ON DUPLICATE KEY UPDATE meta_value = ?`,
                        [updatedAd.wpPostId, metaKey, metaValue, metaValue]
                    );
                }

                console.log('‚úÖ WordPress post updated for post ID:', updatedAd.wpPostId);
            } catch (wpError) {
                console.error('‚ùå WordPress sync error:', wpError);
                // Don't fail the request, just log the error
            } finally {
                if (connection) connection.release();
            }
        } else {
            console.log('‚ö†Ô∏è No WordPress post ID found for ad:', updatedAd._id);
        }

        res.status(200).json({
            success: true,
            message: "Advertisement updated successfully",
            data: updatedAd
        });
    } catch (error) {
        console.error("‚ùå Error editing advertisement:", error);
        res.status(500).json({
            success: false,
            message: "Failed to edit advertisement",
            error: error.message
        });
    }
};



// Bulk publish/unpublish advertisements
// Bulk publish/unpublish advertisements with WordPress sync
export const bulkTogglePublish = async (req, res) => {
    let connection;
    try {
        const { adIds, isPublished } = req.body;

        console.log('Ì†ΩÌ¥ß Bulk toggling publish status with WordPress sync:', { adIds, isPublished });

        if (!Array.isArray(adIds) || adIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Advertisement IDs array is required"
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
            updateData.status = 'approved';
        } else {
            updateData.lastPublishedAt = new Date();
        }

        // Update MongoDB
        const result = await Advertisement.updateMany(
            { _id: { $in: adIds } },
            updateData
        );

        console.log('‚úÖ MongoDB bulk update result:', result);

        // Fetch updated ads to return
        const updatedAds = await Advertisement.find({ _id: { $in: adIds } });

        // ‚úÖ Sync with WordPress for each ad
        const wordpressPromises = [];
        
        for (const ad of updatedAds) {
            if (ad.wpPostId) {
                wordpressPromises.push(
                    (async () => {
                        try {
                            connection = await wordpressPool.getConnection();
                            const wpStatus = isPublished ? 'publish' : 'pending';
                            
                            await connection.execute(
                                `UPDATE UJyed_posts SET post_status = ? WHERE ID = ?`,
                                [wpStatus, ad.wpPostId]
                            );

                            await connection.execute(
                                `UPDATE UJyed_postmeta SET meta_value = ? WHERE post_id = ? AND meta_key = 'is_published'`,
                                [isPublished ? '1' : '0', ad.wpPostId]
                            );

                            console.log(`‚úÖ WordPress post ${ad.wpPostId} updated to: ${wpStatus}`);
                        } catch (wpError) {
                            console.error(`‚ùå WordPress sync error for post ${ad.wpPostId}:`, wpError);
                        } finally {
                            if (connection) connection.release();
                        }
                    })()
                );
            }
        }

        // Wait for all WordPress updates to complete
        await Promise.all(wordpressPromises);

        res.status(200).json({
            success: true,
            message: `${updatedAds.length} advertisements ${isPublished ? 'published' : 'unpublished'} successfully`,
            data: updatedAds
        });
    } catch (error) {
        console.error("‚ùå Error in bulk publish/unpublish:", error);
        res.status(500).json({
            success: false,
            message: "Failed to bulk update advertisement publish status",
            error: error.message
        });
    }
};


// Get published advertisements (for public facing API)
export const getPublishedAdvertisements = async (req, res) => {
    try {
        const { category, district, limit = 20, page = 1 } = req.query;
        
        // Build filter object - only approved AND published ads
        const filter = { 
            status: 'approved',
            isPublished: true 
        };
        
        if (category && category !== 'All') {
            filter.category = category;
        }
        
        if (district && district !== 'All') {
            filter.district = district;
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        // Get published ads, sorted by publish date (newest first)
        const ads = await Advertisement.find(filter)
            .sort({ lastPublishedAt: -1, postingDate: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .populate("userId", "username profilePicture");

        // Get total count for pagination
        const total = await Advertisement.countDocuments(filter);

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
        console.error("Error fetching published ads:", error);
        res.status(500).json({ 
            success: false, 
            message: "Error fetching published ads", 
            error: error.message 
        });
    }
};