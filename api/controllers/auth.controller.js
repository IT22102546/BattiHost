import User from "../models/user.model.js";
import bcryptjs from "bcryptjs";
import { errorHandler } from "../utils/error.js";
import jwt from "jsonwebtoken";
import otpGenerator from "otp-generator";
import twilio from 'twilio';
import dotenv from "dotenv";
import mongoose from "mongoose";


dotenv.config();

const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
  { accountSid: process.env.TWILIO_ACCOUNT_SID }
);

// Debug check
console.log('Twilio Credentials:', {
  accountSid: process.env.TWILIO_ACCOUNT_SID ? '***' + process.env.TWILIO_ACCOUNT_SID.slice(-4) : 'MISSING',
  authToken: process.env.TWILIO_AUTH_TOKEN ? '***' + process.env.TWILIO_AUTH_TOKEN.slice(-4) : 'MISSING',
  sandboxNumber: process.env.WHATSAPP_SANDBOX_NUMBER
});


export const signup = async (req, res, next) => {
    const { username, email, password, mobile } = req.body;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const mobileRegex = /^(071|076|077|075|078|070|074|072)\d{7}$/;
    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+])[A-Za-z\d!@#$%^&*()_+]{5,}$/;

    if (!username || !email || !password || !mobile ||
        username === "" || email === "" || password === "" || mobile === "" ) {
        return next(errorHandler(400, 'All fields are required'));
    } else if (!emailRegex.test(email)) {
        return next(errorHandler(400, 'Invalid email format'));
    } else if (!mobileRegex.test(mobile)) {
        return next(errorHandler(400, 'Invalid mobile number format'));
    } else if (!passwordRegex.test(password)) {
        return next(errorHandler(400, 'Password should be at least 5 characters long and contain at least one uppercase letter, one digit, and one symbol (!@#$%^&*()_+).'));
    } else if (username.length < 5 || username.length > 20) {
        return next(errorHandler(400, 'Username must be between 5 and 20 characters'));
    }

    const hashedPassword = bcryptjs.hashSync(password, 10);
    const newUser = new User({ 
        username, 
        email, 
        password: hashedPassword,  
        mobile, 
        
    });

    try {
        await newUser.save();
        res.status(201).json({ message: "User created successfully" });
    } catch (err) {
        next(err);
    }
};

export const signin = async(req,res,next)=>{
  const {email,password} = req.body;
  if(!email || !password || email==="" || password===""){
    next(errorHandler(400,"All fields are required"));
  }
  try{
    const validUser = await User.findOne({email});
    if(!validUser) return next(errorHandler(404,'User not found!'));
    const validPassword = bcryptjs.compareSync(password,validUser.password);
    if(!validPassword) return next(errorHandler(400,'Invalid Credentials!'));
    const token = jwt.sign({id:validUser._id , isAdmin:validUser.isAdmin},process.env.JWT_SECRET);
    const{password:hashedPassword, ...rest} = validUser._doc;
    const expiryDate = new Date(Date.now()+3600000);
    res.cookie('access_token',token,{httpOnly:true,expires:expiryDate}).status(200).json(rest);
  }catch(error){
    next(error);
  }
}

export const mobileSignin = async(req, res, next) => {
  console.log('Signin request received:', req.body); 
  
  const {email, password} = req.body;
  if(!email || !password || email === "" || password === "") {
    return next(errorHandler(400, "All fields are required"));
  }

  try {
    const validUser = await User.findOne({email});
    if(!validUser) return next(errorHandler(404, 'User not found!'));
    
    const validPassword = bcryptjs.compareSync(password, validUser.password);
    if(!validPassword) return next(errorHandler(400, 'Invalid Credentials!'));
    
    const token = jwt.sign(
      {id: validUser._id, isAdmin: validUser.isAdmin}, 
      process.env.JWT_SECRET,
      { expiresIn: '1d' } // Add expiration for security
    );
    
    // Remove sensitive data before sending
    const userData = validUser.toObject();
    delete userData.password;
    delete userData.verifytoken;
    
    res.status(200).json({
      success: true,
      token,
      user: userData // Ensure this is properly structured
    });
    
  } catch(error) {
    console.error('Signin error:', error); 
    next(error);
  }
}

const sendWhatsAppOtp = async (mobile, otp) => {
  try {
   
    const cleanMobile = mobile.replace(/\D/g, ''); 
    const formattedMobile = `whatsapp:+94${cleanMobile.substring(cleanMobile.length - 9)}`; 
    
    console.log('Sending to:', formattedMobile); 

    const message = await twilioClient.messages.create({
      body: `Your Batticaloa-Adds verification code: ${otp}`,
      from: `whatsapp:${process.env.WHATSAPP_SANDBOX_NUMBER}`,
      to: formattedMobile
    });

    console.log('WhatsApp OTP sent. SID:', message.sid);
    return true;
  } catch (error) {
    console.error('WhatsApp Error Details:', {
      inputMobile: mobile,
      formattedMobile,
      error: error.message,
      code: error.code
    });
    throw new Error(`Failed to send WhatsApp: ${error.message}`);
  }
};



export const requestOtp = async (req, res, next) => {
  const { mobile } = req.body;

  if (!mobile) {
    return next(errorHandler(400, 'Mobile number is required'));
  }

  try {
    const user = await User.findOne({ mobile });
    if (!user) {
      return next(errorHandler(404, 'User not found'));
    }

    const otp = otpGenerator.generate(4, {
      digits: true,
      lowerCaseAlphabets: false,
      upperCaseAlphabets: false,
      specialChars: false
    });

    user.otp = otp;
    user.otpExpires = new Date(Date.now() + 5 * 60 * 1000);
    await user.save();

    try {
      await sendWhatsAppOtp(mobile, otp);
      
      res.status(200).json({
        success: true,
        message: 'OTP sent via WhatsApp',
        instruction: `If you don't see the message, send "${process.env.WHATSAPP_SANDBOX_PHRASE}" to ${process.env.WHATSAPP_SANDBOX_NUMBER} first`,
        mobile: mobile.replace(/(\d{3})\d{4}(\d{3})/, '$1****$2') // Mask mobile
      });
    } catch (error) {
      console.error('WhatsApp sending failed:', error);
      return next(errorHandler(500, 'Failed to send OTP via WhatsApp'));
    }

  } catch (error) {
    next(error);
  }
};

export const verifyOtp = async (req, res, next) => {
  const { mobile, otp } = req.body;
  
  
  console.log('Verification request received:', {
    mobile,
    otp,
    time: new Date().toISOString()
  });


  if (!mobile || !otp) {
    console.log('Missing required fields');
    return next(errorHandler(400, 'Mobile number and OTP are required'));
  }

  if (typeof otp !== 'string' || otp.length !== 4) {
    console.log('Invalid OTP format');
    return next(errorHandler(400, 'Invalid OTP format'));
  }

  try {
    const escapedMobile = mobile.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
  
    const user = await User.findOne({ mobile });

    if (!user) {
      console.log('User not found for mobile:', mobile);
      return next(errorHandler(404, 'User not found'));
    }

    
    console.log('OTP Verification Details:', {
      storedOtp: user.otp,
      inputOtp: otp,
      currentTime: new Date().toISOString(),
      expiryTime: user.otpExpires?.toISOString(),
      isExpired: user.otpExpires && new Date() > new Date(user.otpExpires)
    });

    
    if (!user.otp || !user.otpExpires) {
      console.log('No active OTP found for user');
      return next(errorHandler(400, 'No active OTP found'));
    }

    if (user.otp.toString().trim() !== otp.toString().trim()) {
      console.log('OTP mismatch');
      return next(errorHandler(400, 'Invalid OTP code'));
    }

    if (new Date() > new Date(user.otpExpires)) {
      console.log('OTP expired');
      return next(errorHandler(410, 'OTP has expired. Please request a new one'));
    }


    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

   
    const token = jwt.sign(
      { 
        id: user._id, 
        isAdmin: user.isAdmin,
        mobile: user.mobile
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );


    const userData = user.toObject();
    delete userData.password;
    delete userData.otp;
    delete userData.otpExpires;
    delete userData.verifytoken;

    console.log('OTP verification successful for user:', user._id);

    res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      token,
      user: userData,
      expiresIn: 24 * 60 * 60
    });

  } catch (error) {
    console.error('OTP Verification Error:', {
      error: error.message,
      stack: error.stack,
      time: new Date().toISOString()
    });
    next(errorHandler(500, 'Internal server error during OTP verification'));
  }
};


// In auth.controller.js

export const requestMobileVerification = async (req, res) => {
  const { mobile } = req.body;
  
  // Generate 4-digit OTP
  const otp = Math.floor(1000 + Math.random() * 9000).toString();
  const otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

  try {
    // Find or create user with just mobile number
    const user = await User.findOneAndUpdate(
      { mobile },
      { otp, otpExpires },
      { 
        upsert: true,
        new: true,
        // Disable validation for OTP requests
        runValidators: false 
      }
    );

    // Send OTP via WhatsApp
    await sendWhatsAppOtp(mobile, otp);

    res.json({ 
      success: true, 
      message: "OTP sent",
      tempUserId: user._id // Send back temp ID for verification
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to send OTP" });
  }
};

export const verifyMobileWithOtp = async (req, res) => {
  const { mobile, otp, tempUserId } = req.body;
  
  try {
    // Find by either mobile or tempUserId
    const query = tempUserId ? { _id: tempUserId } : { mobile };
    const user = await User.findOne(query);
    
    if (!user) {
      return res.status(400).json({ error: "Mobile number not found" });
    }
    
    // Check OTP
    if (user.otp !== otp || new Date() > user.otpExpires) {
      return res.status(400).json({ error: "Invalid or expired OTP" });
    }

    // Mark as verified without requiring other fields
    user.isVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save({ validateBeforeSave: false });

    // Return verification token for completing signup
    const token = jwt.sign(
      { mobile: user.mobile, tempUserId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({ 
      success: true, 
      mobile, 
      isVerified: true,
      tempToken: token,
      tempUserId: user._id
    });
  } catch (error) {
    res.status(500).json({ error: "Verification failed" });
  }
};
export const completeSignup = async (req, res) => {
  const { mobile, username, email, tempUserId } = req.body;

  try {
    
    const user = await User.findOne({ 
      _id: tempUserId,
      mobile,
      isVerified: true 
    });

    if (!user) {
      return res.status(400).json({ error: "Mobile not verified or user not found" });
    }

  
    if (!username || !email) {
      return res.status(400).json({ error: "Username and email are required" });
    }

    
    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
      _id: { $ne: tempUserId }
    });
    
    if (existingUser) {
      return res.status(400).json({ 
        error: existingUser.email === email 
          ? "Email already registered" 
          : "Username already taken"
      });
    }

 
    user.username = username;
    user.email = email;
    user.isVerified = true;
    
    await user.save();

    const token = jwt.sign(
      { id: user._id, isAdmin: user.isAdmin },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const userData = user.toObject();
    delete userData.password;
    delete userData.otp;
    delete userData.otpExpires;

    res.json({ 
      success: true, 
      token,
      user: userData,
      expiresIn: 7 * 24 * 60 * 60 // 7 days in seconds
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ 
      error: "Signup failed",
      message: error.message 
    });
  }
};