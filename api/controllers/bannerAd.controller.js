import BannerAd from "../models/BannerAd.model.js";
import fs from "fs";
import path from "path";

// Updated helper function to get the uploads path
const getUploadsPath = () => {
  return path.resolve(process.cwd(), 'uploads', 'banner-ads');
};

export const getBannerAds = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = {};
    
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { externalLink: { $regex: search, $options: "i" } },
        { internalLink: { $regex: search, $options: "i" } }
      ];
    }
    
    const ads = await BannerAd.find(query).sort({ createdAt: -1 });
    res.json(ads);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get a single banner ad by ID
export const getBannerAdById = async (req, res) => {
  try {
    const ad = await BannerAd.findById(req.params.id);
    if (!ad) {
      return res.status(404).json({ message: "Banner ad not found" });
    }
    res.json(ad);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a new banner ad
export const createBannerAd = async (req, res) => {
  try {
    const { name, description, startDate, endDate, status, linkType, externalLink, internalLink, target } = req.body;
    
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ message: "Image file is required" });
    }
    
    // Validate link configuration
    if (linkType === "external" && !externalLink) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: "External link is required when link type is external" });
    }
    
    if (linkType === "internal" && !internalLink) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: "Internal link is required when link type is internal" });
    }
    
    // Check for date conflicts if the ad will be active
    if (status === "Active") {
      const hasConflict = await BannerAd.hasDateConflict(new Date(startDate), new Date(endDate));
      if (hasConflict) {
        // Delete uploaded file if there's a conflict
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({ 
          message: "Date conflict: Another active ad already exists in this date range" 
        });
      }
    }
    
    const ad = new BannerAd({
      name,
      description,
      image: req.file.filename,
      startDate,
      endDate,
      status,
      linkType,
      externalLink: linkType === "external" ? externalLink : "",
      internalLink: linkType === "internal" ? internalLink : "",
      target: target || "_blank"
    });
    
    const savedAd = await ad.save();
    res.status(201).json(savedAd);
  } catch (error) {
    // Delete uploaded file if there's an error
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(400).json({ message: error.message });
  }
};

// Update a banner ad
export const updateBannerAd = async (req, res) => {
  try {
    const { name, description, startDate, endDate, status, linkType, externalLink, internalLink, target } = req.body;
    
    // Validate link configuration
    if (linkType === "external" && !externalLink) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: "External link is required when link type is external" });
    }
    
    if (linkType === "internal" && !internalLink) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: "Internal link is required when link type is internal" });
    }
    
    // Check for date conflicts if the ad will be active
    if (status === "Active") {
      const hasConflict = await BannerAd.hasDateConflict(
        new Date(startDate), 
        new Date(endDate), 
        req.params.id
      );
      
      if (hasConflict) {
        // Delete uploaded file if there's a conflict
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({ 
          message: "Date conflict: Another active ad already exists in this date range" 
        });
      }
    }
    
    const updateData = {
      name,
      description,
      startDate,
      endDate,
      status,
      linkType,
      externalLink: linkType === "external" ? externalLink : "",
      internalLink: linkType === "internal" ? internalLink : "",
      target: target || "_blank"
    };
    
    // If a new image was uploaded
    if (req.file) {
      // Delete the old image
      const oldAd = await BannerAd.findById(req.params.id);
      if (oldAd && oldAd.image) {
        const oldImagePath = path.join(getUploadsPath(), oldAd.image);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      updateData.image = req.file.filename;
    }
    
    const updatedAd = await BannerAd.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );
    
    if (!updatedAd) {
      // Delete uploaded file if ad not found
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({ message: "Banner ad not found" });
    }
    
    res.json(updatedAd);
  } catch (error) {
    // Delete uploaded file if there's an error
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(400).json({ message: error.message });
  }
};

// Delete a banner ad
export const deleteBannerAd = async (req, res) => {
  try {
    const ad = await BannerAd.findById(req.params.id);
    if (!ad) {
      return res.status(404).json({ message: "Banner ad not found" });
    }
    
    // Delete the image file
    if (ad.image) {
      const imagePath = path.join(getUploadsPath(), ad.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }
    
    await BannerAd.findByIdAndDelete(req.params.id);
    res.json({ message: "Banner ad deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update status of a banner ad
export const updateBannerAdStatus = async (req, res) => {
  try {
    const { status } = req.body;
    
    // If activating the ad, check for date conflicts
    if (status === "Active") {
      const ad = await BannerAd.findById(req.params.id);
      if (ad) {
        const hasConflict = await BannerAd.hasDateConflict(
          ad.startDate, 
          ad.endDate, 
          req.params.id
        );
        
        if (hasConflict) {
          return res.status(400).json({ 
            message: "Date conflict: Another active ad already exists in this date range" 
          });
        }
      }
    }
    
    const updatedAd = await BannerAd.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    
    if (!updatedAd) {
      return res.status(404).json({ message: "Banner ad not found" });
    }
    
    res.json(updatedAd);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Get active banner ads for display
export const getActiveBannerAds = async (req, res) => {
  try {
    const now = new Date();
    const ads = await BannerAd.find({
      status: "Active",
      startDate: { $lte: now },
      endDate: { $gte: now }
    });
    
    res.json(ads);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Increment view count
export const incrementBannerAdViews = async (req, res) => {
  try {
    const ad = await BannerAd.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    );
    
    if (!ad) {
      return res.status(404).json({ message: "Banner ad not found" });
    }
    
    res.json(ad);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Increment click count
export const incrementBannerAdClicks = async (req, res) => {
  try {
    const ad = await BannerAd.findByIdAndUpdate(
      req.params.id,
      { $inc: { clicks: 1 } },
      { new: true }
    );
    
    if (!ad) {
      return res.status(404).json({ message: "Banner ad not found" });
    }
    
    res.json(ad);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};