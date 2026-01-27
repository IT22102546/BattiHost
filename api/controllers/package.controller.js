import Package from "../models/package.model.js";

// Helper function to generate unique package ID
const generatePackageId = async () => {
  const count = await Package.countDocuments();
  return `#PKG${String(count + 1).padStart(5, '0')}`;
};

export const createPackage = async (req, res) => {
  try {
    const {
      name,
      type,
      description,
      price,
      duration,
      maxAds,
      features,
      status,
      popularity,
      icon
    } = req.body;

    // Generate unique package ID
    const pid = await generatePackageId();

    const newPackage = new Package({
      pid, // Add the generated pid
      name,
      type,
      description,
      price,
      duration,
      maxAds,
      features: features.filter(f => f.trim() !== ""),
      status,
      popularity: popularity || 'None',
      icon
    });

    const savedPackage = await newPackage.save();
    
    res.status(201).json({
      success: true,
      package: savedPackage
    });
  } catch (error) {
    console.error("Error creating package:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getPackages = async (req, res) => {
  try {
    const { search, status, sortBy, sortOrder } = req.query;
    
    let filter = {};
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { pid: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (status && status !== 'All') {
      filter.status = status;
    }
    
    let sortOptions = {};
    if (sortBy) {
      sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    } else {
      sortOptions = { createdAt: -1 };
    }
    
    const packages = await Package.find(filter).sort(sortOptions);
    
    res.json({
      success: true,
      packages
    });
  } catch (error) {
    console.error("Error fetching packages:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getPackage = async (req, res) => {
  try {
    const pkg = await Package.findById(req.params.id);
    
    if (!pkg) {
      return res.status(404).json({ success: false, message: "Package not found" });
    }
    
    res.json({
      success: true,
      package: pkg
    });
  } catch (error) {
    console.error("Error fetching package:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const updatePackage = async (req, res) => {
  try {
    const {
      name,
      type,
      description,
      price,
      duration,
      maxAds,
      features,
      status,
      popularity,
      icon
    } = req.body;
    
    const updatedPackage = await Package.findByIdAndUpdate(
      req.params.id,
      {
        name,
        type,
        description,
        price,
        duration,
        maxAds,
        features: features.filter(f => f.trim() !== ""),
        status,
        popularity: popularity || 'None',
        icon
      },
      { new: true, runValidators: true }
    );
    
    if (!updatedPackage) {
      return res.status(404).json({ success: false, message: "Package not found" });
    }
    
    res.json({
      success: true,
      package: updatedPackage
    });
  } catch (error) {
    console.error("Error updating package:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const deletePackage = async (req, res) => {
  try {
    const deletedPackage = await Package.findByIdAndDelete(req.params.id);
    
    if (!deletedPackage) {
      return res.status(404).json({ success: false, message: "Package not found" });
    }
    
    res.json({
      success: true,
      message: "Package deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting package:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getPopularPackages = async (req, res) => {
  try {
    const packages = await Package.find({ popularity: 'Popular', status: 'Active' });
    
    res.json({
      success: true,
      packages
    });
  } catch (error) {
    console.error("Error fetching popular packages:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getRecommendedPackages = async (req, res) => {
  try {
    const packages = await Package.find({ popularity: 'Recommended', status: 'Active' });
    
    res.json({
      success: true,
      packages
    });
  } catch (error) {
    console.error("Error fetching recommended packages:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get package by type
// Get package by type with flexible matching
export const getPackageByType = async (req, res) => {
  try {
    const { type } = req.params;
    
    // Clean and normalize the type parameter
    const cleanType = type.toLowerCase().trim();
    
    // Flexible matching for different package type formats
    let pkg = await Package.findOne({ 
      $or: [
        { type: cleanType },
        { type: { $regex: cleanType, $options: 'i' } },
        { name: { $regex: cleanType, $options: 'i' } }
      ],
      status: 'Active' 
    });
    
    if (!pkg) {
      // If no exact match, try to find any active package
      pkg = await Package.findOne({ status: 'Active' });
      
      if (!pkg) {
        return res.status(404).json({ 
          success: false, 
          message: "No active packages found" 
        });
      }
    }
    
    res.json({
      success: true,
      package: pkg
    });
  } catch (error) {
    console.error("Error fetching package by type:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};