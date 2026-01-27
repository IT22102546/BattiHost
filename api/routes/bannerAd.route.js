import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import {
  getBannerAds,
  getBannerAdById,
  createBannerAd,
  updateBannerAd,
  deleteBannerAd,
  updateBannerAdStatus,
  getActiveBannerAds,
  incrementBannerAdViews,
  incrementBannerAdClicks
} from "../controllers/bannerAd.controller.js";

const router = express.Router();

// Use the same relative path structure as advertisement routes
const uploadsPath = path.resolve(process.cwd(), 'uploads', 'banner-ads');

// Ensure uploads directory exists
const ensureUploadsDirExists = () => {
  if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
    console.log(`Created banner ads uploads directory at: ${uploadsPath}`);
  }
};

// Configure multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    ensureUploadsDirExists();
    cb(null, uploadsPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, "banner-ad-" + uniqueSuffix + ext);
  }
});

// Call this function when the server starts
ensureUploadsDirExists();

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB per file
  },
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|gif|webp/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Error: Only images (jpeg, jpg, png, gif, webp) are allowed!"));
    }
  }
});

// Routes
router.get("/", getBannerAds);
router.get("/active", getActiveBannerAds);
router.get("/:id", getBannerAdById);
router.post("/", upload.single("image"), createBannerAd);
router.put("/:id", upload.single("image"), updateBannerAd);
router.delete("/:id", deleteBannerAd);
router.patch("/:id/status", updateBannerAdStatus);
router.post("/:id/view", incrementBannerAdViews);
router.post("/:id/click", incrementBannerAdClicks);

export default router;