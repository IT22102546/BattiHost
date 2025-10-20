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
  paymentCancel
} from "../controllers/advertisement.controller.js";

const router = express.Router();

// Set upload directory path
const uploadsPath = path.resolve('D:/Batti-Adds/Batti-Adds/api/Frontend/uploads');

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
    fileSize: 25 * 1024 * 1024 // 25MB per file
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

// Advertisement Routes
router.post("/submit", upload.array('images', 15), submitAdvertisement);
router.get("/list", getAdvertisements);
router.put("/:id/status", updateAdvertisementStatus);
router.put("/:id/images", updateAdvertisementImages);
router.get("/approved", getApprovedAdvertisements);
router.get("/:id", getAdvertisementById);
router.post("/:id/view", incrementAdvertisementViews);

// Payment Routes
router.post('/verify-payment', verifyPaymentAndCreateAd);
router.post('/payhere-ipn', payHereIPN);
router.get('/pending-payment/:userId', getPendingPaymentAds);
router.post('/create-payment', createPayment);
router.post('/payment-success', paymentSuccess);
router.post('/payment-cancel', paymentCancel);

export default router;