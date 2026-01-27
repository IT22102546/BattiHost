// routes/digitalAdvertisement.route.js
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { 
  getApprovedDigitalAdvertisements, 
  getDigitalAdvertisementById, 
  getDigitalAdvertisements, 
  incrementDigitalAdvertisementViews, 
  submitDigitalAdvertisement, 
  updateDigitalAdvertisementStatus,
  createDigitalMobilePayment,
  createDigitalPayment,
  payHereDigitalIPN,
  getPendingPaymentDigitalAds,
  digitalPaymentSuccess,
  digitalPaymentCancel,
  verifyDigitalPaymentAndCreateAd,
  uploadDigitalImage,
  deleteDigitalAdvertisement,
  toggleDigitalAdvertisementPublish,
  bulkToggleDigitalPublish,
  getPublishedDigitalAdvertisements
} from "../controllers/digitalAdvertisement.controller.js";

const router = express.Router();

// ? SERVER PATH: Use the same relative path as server.js
const uploadsPath = path.resolve(process.cwd(), 'uploads');

// Ensure uploads directory exists
const ensureUploadsDirExists = () => {
  if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
    console.log(`Created digital uploads directory at: ${uploadsPath}`);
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
    cb(null, 'digital-ad-' + uniqueSuffix + ext);
  }
});

// Call this function when the server starts
ensureUploadsDirExists();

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

// ?? IMPORTANT: Payment routes must come BEFORE the :id routes
// Payment routes first
router.get('/payment-success', digitalPaymentSuccess);
router.get('/payment-cancel', digitalPaymentCancel);
router.post('/create-mobile-payment', createDigitalMobilePayment);
router.post('/create-payment', createDigitalPayment);
router.post('/payhere-ipn', payHereDigitalIPN);
router.get('/pending-payment/:userId', getPendingPaymentDigitalAds);
router.post('/verify-payment', verifyDigitalPaymentAndCreateAd);

// Digital Advertisement Routes
router.post("/submit", upload.single('image'), submitDigitalAdvertisement);
router.post("/upload-image", upload.single('image'), uploadDigitalImage);
router.get("/list", getDigitalAdvertisements);
router.put("/:id/status", updateDigitalAdvertisementStatus);
router.get("/approved", getApprovedDigitalAdvertisements);
router.delete("/:id", deleteDigitalAdvertisement);

// ? PUBLISH ROUTES - ADD THESE BEFORE :id
router.put("/:id/publish", toggleDigitalAdvertisementPublish);
router.post("/bulk-publish", bulkToggleDigitalPublish);
router.get("/published/list", getPublishedDigitalAdvertisements);

// ? This should be ABSOLUTELY LAST
router.get("/:id", getDigitalAdvertisementById); // LAST ROUTE
router.post("/:id/view", incrementDigitalAdvertisementViews);

export default router;