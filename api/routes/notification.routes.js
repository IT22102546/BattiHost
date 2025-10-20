import { getNotifications, getNotificationSettings, saveNotificationSettings } from "../controllers/notification.controller.js";
import express from "express";

const router = express.Router();

// Save user notification settings
router.post("/settings", saveNotificationSettings);

// Get user notification settings
router.get("/settings/:userId", getNotificationSettings);

// Get notifications based on categories
router.get("/", getNotifications);

export default router;