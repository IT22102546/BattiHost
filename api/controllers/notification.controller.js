import Notification from "../models/notification.model.js";
import Advertisement from "../models/advertisement.model.js";
import User from "../models/user.model.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get all notifications with filters (Admin view)
export const getNotifications = async (req, res) => {
    try {
        const { 
            status, 
            category, 
            priority, 
            search, 
            startDate, 
            endDate,
            sortBy = 'createdAt',
            sortOrder = 'desc',
            page = 1,
            limit = 20
        } = req.query;

        // Build filter object
        const filter = {};

        if (status && status !== 'All') {
            if (status === 'Active') {
                filter.status = 'Active';
                filter.endDate = { $gte: new Date() };
            } else {
                filter.status = status;
            }
        }

        if (category && category !== 'All') {
            filter.category = category;
        }

        if (priority && priority !== 'All') {
            filter.priority = priority;
        }

        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }

        // Date range filter
        if (startDate) {
            filter.startDate = { $gte: new Date(startDate) };
        }
        if (endDate) {
            filter.endDate = { $lte: new Date(endDate) };
        }

        // Calculate pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        // Sort configuration
        const sort = {};
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

        // Fetch notifications with pagination
        const notifications = await Notification.find(filter)
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit))
            .lean();

        // Get total count for pagination
        const total = await Notification.countDocuments(filter);

        // Get image URLs
        const notificationsWithUrls = notifications.map(notification => {
            const notificationObj = { ...notification };
            
            if (notification.image) {
                notificationObj.imageUrl = `${process.env.BASE_URL || 'https://bc.battiads.com'}/uploads/notifications/${notification.image}`;
            }
            
            return notificationObj;
        });

        res.status(200).json({
            success: true,
            data: notificationsWithUrls,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / parseInt(limit)),
                totalItems: total,
                itemsPerPage: parseInt(limit)
            }
        });
    } catch (error) {
        console.error("Error fetching notifications:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch notifications",
            error: error.message
        });
    }
};

// Get public notifications (for all users)
export const getPublicNotifications = async (req, res) => {
    try {
        const { 
            category, 
            priority, 
            limit = 20,
            page = 1
        } = req.query;
        
        const now = new Date();
        
        // Build filter for public notifications
        const filter = {
            isPublished: true,
            status: 'Active',
            startDate: { $lte: now },
            endDate: { $gte: now }
        };

        if (category && category !== 'All') {
            filter.category = category;
        }

        if (priority && priority !== 'All') {
            filter.priority = priority;
        }

        // Calculate pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        // Sort by priority (Critical first), then by creation date
        const sort = { 
            priority: -1,
            createdAt: -1
        };

        // Fetch notifications with pagination
        const notifications = await Notification.find(filter)
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit))
            .select('title description image linkType externalLink internalLink target category priority startDate endDate createdAt views clicks')
            .lean();

        // Get total count for pagination
        const total = await Notification.countDocuments(filter);

        // Format response with image URLs
        const formattedNotifications = notifications.map(notification => {
            const notificationObj = { ...notification };
            
            if (notification.image) {
                notificationObj.imageUrl = `${process.env.BASE_URL || 'https://bc.battiads.com'}/uploads/notifications/${notification.image}`;
            }
            
            return notificationObj;
        });

        res.status(200).json({
            success: true,
            data: formattedNotifications,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / parseInt(limit)),
                totalItems: total,
                itemsPerPage: parseInt(limit)
            }
        });
    } catch (error) {
        console.error("Error fetching public notifications:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch notifications",
            error: error.message
        });
    }
};

// Get active notifications
export const getActiveNotifications = async (req, res) => {
    try {
        const { category, priority, limit = 10 } = req.query;
        
        const now = new Date();
        
        const filter = {
            status: 'Active',
            isPublished: true,
            startDate: { $lte: now },
            endDate: { $gte: now }
        };

        if (category && category !== 'All') {
            filter.category = category;
        }

        if (priority && priority !== 'All') {
            filter.priority = priority;
        }

        const notifications = await Notification.find(filter)
            .sort({ priority: -1, createdAt: -1 })
            .limit(parseInt(limit))
            .select('title description image linkType externalLink internalLink target category priority startDate endDate createdAt')
            .lean();

        const notificationsWithUrls = notifications.map(notification => {
            const notificationObj = { ...notification };
            
            if (notification.image) {
                notificationObj.imageUrl = `${process.env.BASE_URL || 'https://bc.battiads.com'}/uploads/notifications/${notification.image}`;
            }
            
            return notificationObj;
        });

        res.status(200).json({
            success: true,
            data: notificationsWithUrls
        });
    } catch (error) {
        console.error("Error fetching active notifications:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch active notifications",
            error: error.message
        });
    }
};

// Get notification by ID
export const getNotificationById = async (req, res) => {
    try {
        const { id } = req.params;

        const notification = await Notification.findById(id).lean();

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        if (notification.image) {
            notification.imageUrl = `${process.env.BASE_URL || 'https://bc.battiads.com'}/uploads/notifications/${notification.image}`;
        }

        res.status(200).json({
            success: true,
            data: notification
        });
    } catch (error) {
        console.error("Error fetching notification:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch notification",
            error: error.message
        });
    }
};

// Create new notification
// Update the createNotification function in notification.controller.js
// Create new notification
export const createNotification = async (req, res) => {
    try {
        const {
            title,
            description,
            linkType = 'none',
            externalLink,
            internalLink,
            target = '_blank',
            startDate,
            endDate,
            status = 'Active',
            priority = 'Medium',
            category = 'General',
            isPublished = true,
            isScheduled = false,
            scheduledDate,
            createdBy = null // Add this with default null
        } = req.body;

        // Validate required fields
        if (!title || !description || !endDate) {
            return res.status(400).json({
                success: false,
                message: "Title, description, and end date are required"
            });
        }

        // Validate link type and corresponding link
        if (linkType === 'external' && !externalLink) {
            return res.status(400).json({
                success: false,
                message: "External link is required for external link type"
            });
        }

        if (linkType === 'internal' && !internalLink) {
            return res.status(400).json({
                success: false,
                message: "Internal link is required for internal link type"
            });
        }

        // Validate dates
        const startDateObj = startDate ? new Date(startDate) : new Date();
        const endDateObj = new Date(endDate);

        if (endDateObj <= startDateObj) {
            return res.status(400).json({
                success: false,
                message: "End date must be after start date"
            });
        }

        // Handle image upload
        let imageFilename = null;
        if (req.file) {
            imageFilename = req.file.filename;
        }

        // Create notification - createdBy can be null for common notifications
        const notification = new Notification({
            title,
            description,
            image: imageFilename,
            linkType,
            externalLink: linkType === 'external' ? externalLink : '',
            internalLink: linkType === 'internal' ? internalLink : '',
            target,
            startDate: startDateObj,
            endDate: endDateObj,
            status,
            priority,
            category,
            createdBy, // This can be null
            isPublished,
            isScheduled,
            scheduledDate: isScheduled ? new Date(scheduledDate) : null
        });

        await notification.save();

        const notificationResponse = notification.toObject();
        if (notificationResponse.image) {
            notificationResponse.imageUrl = `${process.env.BASE_URL || 'https://bc.battiads.com'}/uploads/notifications/${notificationResponse.image}`;
        }

        res.status(201).json({
            success: true,
            message: "Notification created successfully",
            data: notificationResponse
        });
    } catch (error) {
        console.error("Error creating notification:", error);
        
        // Clean up uploaded file if there was an error
        if (req.file) {
            try {
                fs.unlinkSync(req.file.path);
            } catch (err) {
                console.error("Error deleting uploaded file:", err);
            }
        }

        res.status(500).json({
            success: false,
            message: "Failed to create notification",
            error: error.message
        });
    }
};
// Update notification
export const updateNotification = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Find notification
        const notification = await Notification.findById(id);
        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        // Validate dates if provided
        if (updateData.endDate) {
            const endDate = new Date(updateData.endDate);
            const startDate = updateData.startDate ? new Date(updateData.startDate) : notification.startDate;
            
            if (endDate <= startDate) {
                return res.status(400).json({
                    success: false,
                    message: "End date must be after start date"
                });
            }
        }

        // Handle image update
        if (req.file) {
            // Delete old image if exists
            if (notification.image) {
                const oldImagePath = path.join(process.cwd(), 'uploads', 'notifications', notification.image);
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }
            
            // Set new image
            updateData.image = req.file.filename;
        }

        // Update notification
        Object.keys(updateData).forEach(key => {
            if (updateData[key] !== undefined) {
                notification[key] = updateData[key];
            }
        });

        notification.updatedAt = new Date();
        await notification.save();

        const notificationResponse = notification.toObject();
        if (notificationResponse.image) {
            notificationResponse.imageUrl = `${process.env.BASE_URL || 'https://bc.battiads.com'}/uploads/notifications/${notificationResponse.image}`;
        }

        res.status(200).json({
            success: true,
            message: "Notification updated successfully",
            data: notificationResponse
        });
    } catch (error) {
        console.error("Error updating notification:", error);
        
        // Clean up uploaded file if there was an error
        if (req.file) {
            try {
                fs.unlinkSync(req.file.path);
            } catch (err) {
                console.error("Error deleting uploaded file:", err);
            }
        }

        res.status(500).json({
            success: false,
            message: "Failed to update notification",
            error: error.message
        });
    }
};

// Delete notification
export const deleteNotification = async (req, res) => {
    try {
        const { id } = req.params;

        const notification = await Notification.findById(id);
        
        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        // Delete associated image file
        if (notification.image) {
            const imagePath = path.join(process.cwd(), 'uploads', 'notifications', notification.image);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        await Notification.findByIdAndDelete(id);

        res.status(200).json({
            success: true,
            message: "Notification deleted successfully"
        });
    } catch (error) {
        console.error("Error deleting notification:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete notification",
            error: error.message
        });
    }
};

// Update notification status
export const updateNotificationStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['Active', 'Inactive', 'Expired'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status value"
            });
        }

        const notification = await Notification.findByIdAndUpdate(
            id,
            { 
                status,
                updatedAt: new Date()
            },
            { new: true, runValidators: true }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        const notificationResponse = notification.toObject();
        if (notificationResponse.image) {
            notificationResponse.imageUrl = `${process.env.BASE_URL || 'https://bc.battiads.com'}/uploads/notifications/${notificationResponse.image}`;
        }

        res.status(200).json({
            success: true,
            message: "Notification status updated",
            data: notificationResponse
        });
    } catch (error) {
        console.error("Error updating notification status:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update notification status",
            error: error.message
        });
    }
};

// Increment notification views
export const incrementNotificationViews = async (req, res) => {
    try {
        const { id } = req.params;

        const updatedNotification = await Notification.findByIdAndUpdate(
            id,
            { $inc: { views: 1 } },
            { new: true }
        );

        if (!updatedNotification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "View count incremented",
            data: updatedNotification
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

// Increment notification clicks
export const incrementNotificationClicks = async (req, res) => {
    try {
        const { id } = req.params;

        const updatedNotification = await Notification.findByIdAndUpdate(
            id,
            { $inc: { clicks: 1 } },
            { new: true }
        );

        if (!updatedNotification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Click count incremented",
            data: updatedNotification
        });
    } catch (error) {
        console.error("Error incrementing click count:", error);
        res.status(500).json({
            success: false,
            message: "Failed to increment click count",
            error: error.message
        });
    }
};

// Get notification statistics
export const getNotificationStats = async (req, res) => {
    try {
        const now = new Date();
        
        // Count notifications by status
        const activeCount = await Notification.countDocuments({ 
            status: 'Active',
            endDate: { $gte: now }
        });
        
        const inactiveCount = await Notification.countDocuments({ 
            status: 'Inactive'
        });
        
        const expiredCount = await Notification.countDocuments({ 
            status: 'Expired'
        });
        
        // Count by category
        const categoryStats = await Notification.aggregate([
            {
                $group: {
                    _id: '$category',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } }
        ]);
        
        // Count by priority
        const priorityStats = await Notification.aggregate([
            {
                $group: {
                    _id: '$priority',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } }
        ]);
        
        // Get recent activity (last 7 days)
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const recentActivity = await Notification.countDocuments({
            createdAt: { $gte: sevenDaysAgo }
        });

        res.status(200).json({
            success: true,
            stats: {
                total: activeCount + inactiveCount + expiredCount,
                active: activeCount,
                inactive: inactiveCount,
                expired: expiredCount,
                byCategory: categoryStats,
                byPriority: priorityStats,
                recentActivity: recentActivity
            }
        });
    } catch (error) {
        console.error("Error fetching notification statistics:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch notification statistics",
            error: error.message
        });
    }
};

// Toggle notification publish status
export const toggleNotificationPublish = async (req, res) => {
    try {
        const { id } = req.params;
        const { isPublished } = req.body;

        const updateData = {
            isPublished: isPublished,
            updatedAt: new Date()
        };

        if (isPublished) {
            updateData.publishedAt = new Date();
        }

        const updatedNotification = await Notification.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!updatedNotification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        const notificationResponse = updatedNotification.toObject();
        if (notificationResponse.image) {
            notificationResponse.imageUrl = `${process.env.BASE_URL || 'https://bc.battiads.com'}/uploads/notifications/${notificationResponse.image}`;
        }

        res.status(200).json({
            success: true,
            message: `Notification ${isPublished ? 'published' : 'unpublished'} successfully`,
            data: notificationResponse
        });
    } catch (error) {
        console.error("Error toggling notification publish status:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update notification publish status",
            error: error.message
        });
    }
};

// Bulk delete notifications
export const bulkDeleteNotifications = async (req, res) => {
    try {
        const { notificationIds } = req.body;

        if (!Array.isArray(notificationIds) || notificationIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Notification IDs array is required"
            });
        }

        // Get notifications to delete their images
        const notifications = await Notification.find({ _id: { $in: notificationIds } });
        
        // Delete associated image files
        notifications.forEach(notification => {
            if (notification.image) {
                const imagePath = path.join(process.cwd(), 'uploads', 'notifications', notification.image);
                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            }
        });

        // Delete notifications
        const result = await Notification.deleteMany({ _id: { $in: notificationIds } });

        res.status(200).json({
            success: true,
            message: `${result.deletedCount} notifications deleted successfully`,
            deletedCount: result.deletedCount
        });
    } catch (error) {
        console.error("Error in bulk delete notifications:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete notifications",
            error: error.message
        });
    }
};


export const markNotificationAsRead = async (req, res) => {
  try {
    const { userId, notificationId, notificationType = 'common' } = req.body;

    if (!userId || !notificationId) {
      return res.status(400).json({ 
        success: false, 
        message: "User ID and notification ID are required" 
      });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }

    // Initialize readNotifications array if it doesn't exist
    if (!user.readNotifications) {
      user.readNotifications = [];
    }

    // Add notification to read list if not already there
    const notificationKey = `${notificationType}_${notificationId}`;
    if (!user.readNotifications.includes(notificationKey)) {
      user.readNotifications.push(notificationKey);
      await user.save();
    }

    // If it's a common notification, also increment the views count
    if (notificationType === 'common') {
      await Notification.findByIdAndUpdate(
        notificationId,
        { $inc: { views: 1 } },
        { new: true }
      );
    }

    res.json({
      success: true,
      message: "Notification marked as read"
    });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// UPDATED: Get mobile notifications combining both types
export const getMobileNotifications = async (req, res) => {
  try {
    const { userId, categories } = req.query;
    
    if (!userId) {
      return res.status(400).json({ success: false, message: "User ID is required" });
    }

    // Convert categories string to array
    const categoryArray = categories ? categories.split(',') : [];
    
    // Get user to check read notifications
    const user = await User.findById(userId);
    const readNotifications = user?.readNotifications || [];

    const now = new Date();
    const allNotifications = [];

    // 1. Get COMMON notifications (from Notification model)
    // For Notification model: Check status = 'Active', isPublished = true, and valid dates
    const commonNotificationsFilter = {
      status: 'Active',        // Notification model uses status
      isPublished: true,      // Also check isPublished for Notification model
      startDate: { $lte: now },
      endDate: { $gte: now },
      createdBy: null         // Common notifications (not user-specific)
    };

    const commonNotifications = await Notification.find(commonNotificationsFilter)
      .sort({ priority: -1, createdAt: -1 })
      .limit(10)
      .lean();

    // Format common notifications
    commonNotifications.forEach(notification => {
      const notificationKey = `common_${notification._id}`;
      const isRead = readNotifications.includes(notificationKey);
      
      // Get image URL if exists
      let imageUrl = null;
      if (notification.image) {
        imageUrl = `${process.env.BASE_URL || 'https://bc.battiads.com'}/uploads/notifications/${notification.image}`;
      }
      
      allNotifications.push({
        _id: notification._id,
        type: 'common',
        title: notification.title,
        message: notification.description,
        category: notification.category || 'General',
        image: notification.image,
        imageUrl: imageUrl,
        linkType: notification.linkType,
        externalLink: notification.externalLink,
        internalLink: notification.internalLink,
        target: notification.target,
        createdAt: notification.createdAt,
        read: isRead,
        priority: notification.priority || 'Medium'
      });
    });

    // 2. Get PERSONALIZED AD notifications (if categories are selected)
    if (categoryArray.length > 0) {
      // For Advertisement model: Check status = 'approved', isPublished = true
      const ads = await Advertisement.find({
        category: { $in: categoryArray },
        status: 'approved',
        isPublished: true // Advertisement model has isPublished field
      })
      .sort({ createdAt: -1 })
      .limit(10);

      // Format ad notifications
      ads.forEach(ad => {
        const notificationKey = `ad_${ad._id}`;
        const isRead = readNotifications.includes(notificationKey);
        
        // Get image URL
        let imageUrl = null;
        if (ad.images && ad.images.length > 0) {
          // Assuming images are stored with full URL or path
          imageUrl = ad.images[0].startsWith('http') 
            ? ad.images[0] 
            : `${process.env.BASE_URL || 'https://bc.battiads.com'}/uploads/${ad.images[0]}`;
        }
        
        allNotifications.push({
          _id: ad._id,
          type: 'ad',
          title: ad.heading,
          message: `New ${ad.category} ad: ${ad.details?.substring(0, 100)}...` || `New ${ad.category} advertisement`,
          category: ad.category,
          adId: ad._id,
          images: ad.images,
          image: ad.images && ad.images.length > 0 ? ad.images[0] : null,
          imageUrl: imageUrl,
          createdAt: ad.createdAt,
          read: isRead,
          priority: 'Medium'
        });
      });
    }

    // Sort all notifications by createdAt (newest first)
    allNotifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      notifications: allNotifications
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// GET USER'S READ NOTIFICATIONS
export const getReadNotifications = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ 
        success: false, 
        message: "User ID is required" 
      });
    }

    const user = await User.findById(userId).select("readNotifications");
    
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }

    res.json({
      success: true,
      readNotifications: user.readNotifications || []
    });
  } catch (error) {
    console.error("Error fetching read notifications:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// CLEAR ALL READ NOTIFICATIONS
export const clearReadNotifications = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ 
        success: false, 
        message: "User ID is required" 
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { readNotifications: [] } },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }

    res.json({
      success: true,
      message: "All notifications cleared"
    });
  } catch (error) {
    console.error("Error clearing notifications:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const saveNotificationSettings = async (req, res) => {
  try {
    const { userId, categories, time } = req.body;

    console.log("Received notification settings:", req.body);

    if (!userId) {
      return res.status(400).json({ success: false, message: "User ID is required" });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { notificationSettings: { categories, time } },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.json({
      success: true,
      message: "Notification settings updated",
      notificationSettings: user.notificationSettings,
    });
  } catch (error) {
    console.error("Error saving notification settings:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get notification settings
export const getNotificationSettings = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).select("notificationSettings");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.json({
      success: true,
      notificationSettings: user.notificationSettings || { categories: [], time: null },
    });
  } catch (error) {
    console.error("Error fetching notification settings:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};
