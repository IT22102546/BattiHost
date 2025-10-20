import Duty from "../models/duty.model.js";

export const createDuty = async (req, res) => {
  try {
    const { id, title, description, conditions, status } = req.body;
    
    // Generate ID if not provided
    const dutyId = id || `#D${Math.floor(1000 + Math.random() * 9000)}`;
    
    const newDuty = new Duty({
      id: dutyId,
      title,
      description,
      conditions,
      status
    });
    
    const savedDuty = await newDuty.save();
    
    res.status(201).json({
      success: true,
      duty: savedDuty
    });
  } catch (error) {
    console.error("Error creating duty:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getDuties = async (req, res) => {
  try {
    const duties = await Duty.find().sort({ createdAt: -1 });
    
    res.json({
      success: true,
      duties
    });
  } catch (error) {
    console.error("Error fetching duties:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getDuty = async (req, res) => {
  try {
    const duty = await Duty.findOne({ id: req.params.id });
    
    if (!duty) {
      return res.status(404).json({ success: false, message: "Duty not found" });
    }
    
    res.json({
      success: true,
      duty
    });
  } catch (error) {
    console.error("Error fetching duty:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};



// Update function
export const updateDuty = async (req, res) => {
  try {
    const { title, description, conditions, status } = req.body;
    
    // Use MongoDB _id instead of custom id field
    const updatedDuty = await Duty.findByIdAndUpdate(
      req.params.id, // Now using MongoDB _id
      { title, description, conditions, status },
      { new: true, runValidators: true }
    );
    
    if (!updatedDuty) {
      return res.status(404).json({ success: false, message: "Duty not found" });
    }
    
    res.json({
      success: true,
      duty: updatedDuty
    });
  } catch (error) {
    console.error("Error updating duty:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Delete function
export const deleteDuty = async (req, res) => {
  try {
    // Use MongoDB _id instead of custom id field
    const deletedDuty = await Duty.findByIdAndDelete(req.params.id);
    
    if (!deletedDuty) {
      return res.status(404).json({ success: false, message: "Duty not found" });
    }
    
    res.json({
      success: true,
      message: "Duty deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting duty:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getActiveDuties = async (req, res) => {
  try {
    const duties = await Duty.find({ status: "active" }).sort({ createdAt: -1 });
    
    res.json({
      success: true,
      duties
    });
  } catch (error) {
    console.error("Error fetching active duties:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch duties",
      error: error.message 
    });
  }
};