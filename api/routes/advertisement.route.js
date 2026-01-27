import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

import { 
  getAdvertisementById, 
  getAdvertisements, 
  getApprovedAdvertisements, 
  incrementAdvertisementViews, 
  submitAdvertisement, 
  updateAdvertisementStatus, 
  updateAdvertisementImages, 
  verifyPaymentAndCreateAd, 
  payHereIPN, 
  getPendingPaymentAds,
  createPayment,
  paymentSuccess,
  paymentCancel,
  createMobilePayment,
  uploadImages,
  updateAdvertisementDistrictCategory,
  deleteAdvertisement,
   getAdvertisementStats,
   getAdTypeStats,
   getRecentActivities,
   toggleAdvertisementPublish,
   bulkTogglePublish,
   getPublishedAdvertisements,
   editAdvertisement
  
   
   
} from "../controllers/advertisement.controller.js";

import {
  getPublishedWordpressPosts,
  getWordpressPostById,
  getCombinedAds,
  
 
   
} from "../controllers/wordpress.controller.js";


const router = express.Router();

// ? SERVER PATH: Use the same relative path as server.js
const uploadsPath = path.resolve(process.cwd(), 'uploads');

// Ensure uploads directory exists
const ensureUploadsDirExists = () => {
  if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
    console.log(`Created uploads directory at: ${uploadsPath}`);
  }
};

// Configure multer to use the same path
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    ensureUploadsDirExists();
    cb(null, uploadsPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'ad-' + uniqueSuffix + ext);
  }
});

// Call this function when the server starts
ensureUploadsDirExists();

// Configure multer for multiple image uploads
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 150 * 1024 * 1024 // 25MB per file
  },
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|gif/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Error: Only images (jpeg, jpg, png, gif) are allowed!'));
    }
  }
});

// ? FIXED: CORRECT ROUTE ORDER AND HTTP METHODS

// ==================== PAYMENT ROUTES (MUST COME FIRST) ====================
router.get("/payment-success", paymentSuccess); // ? Changed from POST to GET
router.get("/payment-cancel", paymentCancel);   // ? Changed from POST to GET
router.post("/payhere-ipn", payHereIPN);
router.post("/create-payment", createPayment);
router.post("/create-mobile-payment", createMobilePayment);
router.post("/verify-payment", verifyPaymentAndCreateAd);
router.get("/pending-payment/:userId", getPendingPaymentAds);



// ==================== ADVERTISEMENT ROUTES ====================
router.post("/submit", upload.array('images', 15), submitAdvertisement);
router.post("/upload-images", upload.array('images', 15), uploadImages);
router.get("/list", getAdvertisements);
router.get("/stats", getAdvertisementStats);
router.get("/ad-type-stats", getAdTypeStats);
router.get("/activities", getRecentActivities);
router.get("/approved", getApprovedAdvertisements);
router.put("/:id/status", updateAdvertisementStatus);
router.put("/:id/images", updateAdvertisementImages);
router.post("/:id/view", incrementAdvertisementViews);
router.put("/:id/district-category", updateAdvertisementDistrictCategory);
// Add this route (if not already there)
router.delete("/:id", deleteAdvertisement);

router.put("/:id/publish", toggleAdvertisementPublish);
router.post("/bulk-publish", bulkTogglePublish);
router.get("/published/list", getPublishedAdvertisements);
router.put('/:id/edit', editAdvertisement);



router.get("/wordpress/posts", getPublishedWordpressPosts);
router.get("/wordpress/posts/:id", getWordpressPostById);
router.get("/combined/list", getCombinedAds);


// ==================== PARAMETERIZED ROUTES (MUST COME LAST) ====================
router.get("/:id", getAdvertisementById);

export default router;