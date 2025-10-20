// routes/digitalAdvertisement.route.js
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { getApprovedDigitalAdvertisements, getDigitalAdvertisementById, getDigitalAdvertisements, incrementDigitalAdvertisementViews, submitDigitalAdvertisement, updateDigitalAdvertisementStatus } from "../controllers/digitalAdvertisement.controller.js";

const router = express.Router();

// Set upload directory path
const uploadsPath = path.resolve('D:/Batti-Adds/Batti-Adds/api/Frontend/uploads');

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

// Routes - Changed from upload.array to upload.single
router.post("/submit", upload.single('image'), submitDigitalAdvertisement); // Single image
router.get("/list", getDigitalAdvertisements);
router.put("/:id/status", updateDigitalAdvertisementStatus);
router.get("/approved", getApprovedDigitalAdvertisements);
router.get("/:id", getDigitalAdvertisementById);
router.post("/:id/view", incrementDigitalAdvertisementViews);

export default router;