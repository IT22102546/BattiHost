// notification.controller.js
import Advertisement from "../models/advertisement.model.js";
import User from "../models/user.model.js";

export const getNotifications = async (req, res) => {
  try {
    const { userId, categories } = req.query;
    
    if (!userId) {
      return res.status(400).json({ success: false, message: "User ID is required" });
    }

    // Convert categories string to array
    const categoryArray = categories ? categories.split(',') : [];
    
    if (categoryArray.length === 0) {
      return res.json({ success: true, notifications: [] });
    }

    // Find approved advertisements in the selected categories
    const ads = await Advertisement.find({
      category: { $in: categoryArray },
      status: 'approved'
    })
    .sort({ createdAt: -1 })
    .limit(20); // Limit to recent 20 ads

    // Format as notifications
    const notifications = ads.map(ad => ({
      _id: ad._id,
      title: ad.heading, // Use the ad heading as notification title
      message: `New ${ad.category} ad: ${ad.details.substring(0, 100)}...`,
      category: ad.category,
      adId: ad._id,
      images: ad.images, // Include the images array
      image: ad.images && ad.images.length > 0 ? ad.images[0] : null, // Include the first image
      createdAt: ad.createdAt,
      read: false // You might want to track read status per user
    }));

    res.json({
      success: true,
      notifications
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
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