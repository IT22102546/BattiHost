// controllers/bugReport.controller.js
import BugReport from "../models/bugReport.model.js";
import User from "../models/user.model.js";
import fs from "fs";
import path from "path";

// Submit new bug report - Original approach with multiple file upload
// Submit new bug report - Updated to handle anonymous users
export const submitBugReport = async (req, res) => {
  try {
    const { 
      username,
      userId,
      issue, 
      bugType, 
      description, 
      contactNumber
    } = req.body;

    // Validate required fields
    if (!issue || !bugType || !description || !contactNumber) {
      return res.status(400).json({ 
        success: false, 
        message: "All required fields must be provided" 
      });
    }

    // Handle user information - allow anonymous submissions
    let finalUsername = username;
    let finalUserId = null;

    if (userId && userId !== 'anonymous') {
      // User is logged in - verify user exists
      const user = await User.findById(userId);
      if (user) {
        finalUserId = user._id;
        finalUsername = user.username; // Use the username from the user record
      }
    }

    // If no username provided for anonymous user, use default
    if (!finalUsername) {
      finalUsername = 'Anonymous User';
    }

    // Process uploaded files (up to 3 images)
    const imagePaths = req.files ? req.files.map(file => `/uploads/${file.filename}`) : [];

    // Create new bug report
    const newBugReport = new BugReport({
      userId: finalUserId, // This will be null for anonymous users
      username: finalUsername,
      issue,
      bugType,
      description,
      contactNumber,
      images: imagePaths,
      status: 'pending',
      isAnonymous: !finalUserId // Flag to identify anonymous reports
    });

    await newBugReport.save();

    res.status(201).json({
      success: true,
      message: "Bug report submitted successfully",
      data: newBugReport
    });
  } catch (error) {
    console.error("Error submitting bug report:", error);
    
    // Clean up uploaded files if there was an error
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        try {
          fs.unlinkSync(file.path);
        } catch (err) {
          console.error("Error deleting uploaded file:", err);
        }
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to submit bug report",
      error: error.message
    });
  }
};
// Get bug reports (with filtering options)
export const getBugReports = async (req, res) => {
  try {
    const { status, userId } = req.query;
    const filter = {};
    
    if (status) filter.status = status;
    if (userId) filter.userId = userId;

    const bugReports = await BugReport.find(filter)
      .sort({ createdAt: -1 })
      .populate('userId', 'username profilePicture');

    res.status(200).json({
      success: true,
      data: bugReports
    });
  } catch (error) {
    console.error("Error fetching bug reports:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch bug reports",
      error: error.message
    });
  }
};

// Get bug report by ID
export const getBugReportById = async (req, res) => {
  try {
    const bugReport = await BugReport.findById(req.params.id)
      .populate('userId', 'username profilePicture');

    if (!bugReport) {
      return res.status(404).json({ 
        success: false, 
        message: "Bug report not found" 
      });
    }

    res.status(200).json({
      success: true,
      data: bugReport
    });
  } catch (error) {
    console.error("Error fetching bug report:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};

// Update bug report status (for admin)
export const updateBugReportStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, resolutionNotes } = req.body;

    if (!['pending', 'in_progress', 'resolved'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value"
      });
    }

    const updateData = { status };
    if (status === 'resolved' && resolutionNotes) {
      updateData.resolutionNotes = resolutionNotes;
    }

    const updatedBugReport = await BugReport.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    if (!updatedBugReport) {
      return res.status(404).json({
        success: false,
        message: "Bug report not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Bug report status updated",
      data: updatedBugReport
    });
  } catch (error) {
    console.error("Error updating bug report status:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update bug report status",
      error: error.message
    });
  }
};

export const deleteBugReport = async (req, res) => {
  try {
    const { id } = req.params;

    // Find the bug report first to get image paths
    const bugReport = await BugReport.findById(id);
    
    if (!bugReport) {
      return res.status(404).json({
        success: false,
        message: "Bug report not found"
      });
    }

    // Delete associated image files from server
    if (bugReport.images && bugReport.images.length > 0) {
      bugReport.images.forEach(imagePath => {
        try {
          // Extract filename from path and construct full server path
          const filename = imagePath.split('/').pop();
          const filePath = path.join(process.cwd(), 'uploads', filename);
          
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`Deleted image file: ${filePath}`);
          }
        } catch (fileError) {
          console.error("Error deleting image file:", fileError);
          // Continue with deletion even if file deletion fails
        }
      });
    }

    // Delete the bug report from database
    await BugReport.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Bug report deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting bug report:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete bug report",
      error: error.message
    });
  }
};