// routes/notification.routes.js
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import {
    getNotifications,
    getNotificationById,
    createNotification,
    updateNotification,
    deleteNotification,
    updateNotificationStatus,
    getActiveNotifications,
    incrementNotificationViews,
    incrementNotificationClicks,
    getNotificationStats,
    toggleNotificationPublish,
    bulkDeleteNotifications,
    getPublicNotifications,
    saveNotificationSettings,
    getNotificationSettings,
    getMobileNotifications,
    markNotificationAsRead,
    getReadNotifications,
    clearReadNotifications
    
    
} from "../controllers/notification.controller.js";

const router = express.Router();

// Configure uploads directory for notifications
const uploadsPath = path.resolve(process.cwd(), 'uploads', 'notifications');

// Ensure uploads directory exists
const ensureUploadsDirExists = () => {
    if (!fs.existsSync(uploadsPath)) {
        fs.mkdirSync(uploadsPath, { recursive: true });
        console.log(`Created notifications uploads directory at: ${uploadsPath}`);
    }
};

ensureUploadsDirExists();

// Configure multer for image upload
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        ensureUploadsDirExists();
        cb(null, uploadsPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname);
        cb(null, "notification-" + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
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


router.post("/settings", saveNotificationSettings);
router.get("/settings/:userId", getNotificationSettings);
router.get("/mobile", getMobileNotifications);

router.post("/mark-read", markNotificationAsRead);
router.get("/read/:userId", getReadNotifications);
router.post("/clear-read", clearReadNotifications);


// Public routes (no authentication required)
router.get("/public", getPublicNotifications); // Get all public notifications
router.get("/active", getActiveNotifications); // Get only active notifications
router.post("/:id/view", incrementNotificationViews); // Track views
router.post("/:id/click", incrementNotificationClicks); // Track clicks

// Admin routes (you might want to keep auth for these)
router.get("/", getNotifications); // Get all notifications (admin view)
router.get("/stats", getNotificationStats); // Get statistics
router.get("/:id", getNotificationById); // Get single notification
router.post("/", upload.single("image"), createNotification); // Create notification
router.put("/:id", upload.single("image"), updateNotification); // Update notification
router.delete("/:id", deleteNotification); // Delete notification
router.patch("/:id/status", updateNotificationStatus); // Update status
router.patch("/:id/publish", toggleNotificationPublish); // Toggle publish status
router.post("/bulk-delete", bulkDeleteNotifications); // Bulk delete

export default router;