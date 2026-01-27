import express from "express";
import {
  getAllUsers,
  getUserById,
  createAdminUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  getUserStats,
  getUserPackage,
  updateUserPackage,
  decrementPackageAds,
  bulkDeleteUsers,
  bulkExportUsers,
  updateProfile
} from "../controllers/user.controller.js";
import { verifyAdmin, verifyToken } from "../utils/verifyUser.js";
import { bypassVerifyToken, bypassVerifyAdmin } from "../utils/bypassAuth.js";

const BYPASS_AUTH = process.env.NODE_ENV !== 'production';

const router = express.Router();


const authMiddleware = BYPASS_AUTH ? bypassVerifyToken : verifyToken;
const adminMiddleware = BYPASS_AUTH ? bypassVerifyAdmin : verifyAdmin;

router.put("/profile/update", authMiddleware, updateProfile);

router.delete("/bulk-delete", authMiddleware, adminMiddleware, bulkDeleteUsers);
router.post("/bulk-export", authMiddleware, adminMiddleware, bulkExportUsers);

// Regular routes
router.get("/", authMiddleware, adminMiddleware, getAllUsers);
router.get("/stats", authMiddleware, adminMiddleware, getUserStats);
router.post("/admin", authMiddleware, adminMiddleware, createAdminUser);

// Parameterized routes (should come after specific routes)
router.get("/:id", authMiddleware, adminMiddleware, getUserById);
router.put("/:id", authMiddleware, adminMiddleware, updateUser);
router.delete("/:id", authMiddleware, adminMiddleware, deleteUser);
router.patch("/:id/toggle-status", authMiddleware, adminMiddleware, toggleUserStatus);
router.get("/:id/package", authMiddleware, getUserPackage);
router.put("/:id/package", authMiddleware, adminMiddleware, updateUserPackage);
router.patch("/:id/package/decrement", authMiddleware, decrementPackageAds);

export default router;