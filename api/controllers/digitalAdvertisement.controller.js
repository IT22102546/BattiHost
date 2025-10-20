import DigitalAdvertisement from "../models/digitalAdvertisement.model.js";
import User from "../models/user.model.js";
import fs from "fs";

// Submit new digital advertisement
export const submitDigitalAdvertisement = async (req, res) => {
    try {
        const { 
            userId,
            username,
            groupName, 
            groupIntro, 
            groupLink, 
            whatsapp
        } = req.body;

        if (!userId) {
            return res.status(400).json({ 
                success: false, 
                message: "User ID is required" 
            });
        }
        
        // Get user info
        const user = await User.findById(userId);
        if (!user) {
            return res.status(400).json({ 
                success: false, 
                message: "User not found" 
            });
        }

        // Process uploaded file (single image)
        const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

        // Create new digital advertisement
        const newDigitalAd = new DigitalAdvertisement({
            userId,
            username: user.username,
            groupName,
            groupIntro,
            groupLink,
            whatsapp,
            image: imagePath,  // Single image
            verifiedContact: user.mobile,
            status: 'pending'
        });

        await newDigitalAd.save();

        res.status(201).json({
            success: true,
            message: "Digital advertisement submitted successfully",
            data: newDigitalAd
        });
    } catch (error) {
        console.error("Error submitting digital advertisement:", error);
        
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
            message: "Failed to submit digital advertisement",
            error: error.message
        });
    }
};

// Get digital advertisements (with filtering options)
export const getDigitalAdvertisements = async (req, res) => {
    try {
        const { status, userId } = req.query;
        const filter = {};
        
        if (status) filter.status = status;
        if (userId) filter.userId = userId;

        const ads = await DigitalAdvertisement.find(filter)
            .sort({ postingDate: -1 })
            .populate('userId', 'username profilePicture');

        res.status(200).json({
            success: true,
            data: ads
        });
    } catch (error) {
        console.error("Error fetching digital advertisements:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch digital advertisements",
            error: error.message
        });
    }
};

// Update digital advertisement status (for admin)
export const updateDigitalAdvertisementStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, rejectionReason } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status value"
            });
        }

        const updateData = { status };
        if (status === 'rejected' && rejectionReason) {
            updateData.rejectionReason = rejectionReason;
        }

        const updatedAd = await DigitalAdvertisement.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        );

        if (!updatedAd) {
            return res.status(404).json({
                success: false,
                message: "Digital advertisement not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Digital advertisement status updated",
            data: updatedAd
        });
    } catch (error) {
        console.error("Error updating digital advertisement status:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update digital advertisement status",
            error: error.message
        });
    }
};

// Get approved digital advertisements
export const getApprovedDigitalAdvertisements = async (req, res) => {
  try {
    // Build filter object
    const filter = { status: 'approved' };

    // Get approved ads, sorted by posting date (newest first)
    const ads = await DigitalAdvertisement.find(filter)
      .sort({ postingDate: -1 })
      .populate("userId", "username profilePicture");

    res.status(200).json({ 
      success: true, 
      data: ads 
    });
  } catch (error) {
    console.error("Error fetching approved digital ads:", error);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching approved digital ads", 
      error: error.message 
    });
  }
};

export const getDigitalAdvertisementById = async (req, res) => {
  try {
    const ad = await DigitalAdvertisement.findById(req.params.id)
      .populate('userId', 'username profilePicture');

    if (!ad) {
      return res.status(404).json({ 
        success: false, 
        message: "Digital advertisement not found" 
      });
    }

    res.status(200).json({
      success: true,
      data: ad
    });
  } catch (error) {
    console.error("Error fetching digital ad:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};

// Increment digital advertisement views
export const incrementDigitalAdvertisementViews = async (req, res) => {
  try {
    const { id } = req.params;
    
    const updatedAd = await DigitalAdvertisement.findByIdAndUpdate(
      id,
      { $inc: { views: 1 } },
      { new: true }
    );

    if (!updatedAd) {
      return res.status(404).json({
        success: false,
        message: "Digital advertisement not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "View count incremented",
      data: updatedAd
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