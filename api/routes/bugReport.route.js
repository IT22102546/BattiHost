// routes/bugReport.route.js
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { 
  getBugReportById, 
  getBugReports, 
  submitBugReport, 
  updateBugReportStatus,
  deleteBugReport
} from "../controllers/bugReport.controller.js";

const router = express.Router();

// ? SERVER PATH: Use the same relative path as server.js and digitalAdvertisement.route.js
const uploadsPath = path.resolve(process.cwd(), 'uploads');

// Ensure uploads directory exists
const ensureUploadsDirExists = () => {
  if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
    console.log(`Created bug report uploads directory at: ${uploadsPath}`);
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
    cb(null, 'bug-report-' + uniqueSuffix + ext);
  }
});

// Call this function when the server starts
ensureUploadsDirExists();

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB per file
    files: 3 // Maximum 3 files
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

// Routes - Keep the original approach with upload.array
router.post("/submit", upload.array('images', 3), submitBugReport);
router.get("/list", getBugReports);
router.get("/:id", getBugReportById);
router.put("/:id/status", updateBugReportStatus);
router.delete("/:id", deleteBugReport);
export default router;