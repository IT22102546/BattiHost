import User from "../models/user.model.js";
import bcryptjs from "bcryptjs";
import { errorHandler } from "../utils/error.js";
import jwt from "jsonwebtoken";
import otpGenerator from "otp-generator";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

// QuickSend configuration based on documentation
const QUICKSEND_CONFIG = {
  email: 'battiads.lk@gmail.com', // Your registered email
  apiKey: '69529689668f5e38d20afa891308620',
  senderID:'Batti ADS',
  baseURL: 'https://quicksend.lk/Client/api.php'
};

// QuickSend SMS function using correct API
const sendSmsOtp = async (mobile, otp) => {
  // Your existing SMS implementation
  try {
    const cleanMobile = mobile.replace(/\D/g, '');
    const formattedMobile = cleanMobile.startsWith('94') 
      ? cleanMobile.substring(2)
      : cleanMobile;
    
    console.log('Sending SMS via QuickSend to:', formattedMobile);

    const message = `Your Batticaloa Ads verification code: ${otp}. Valid for 5 minutes.`;

    const response = await axios.post(
      QUICKSEND_CONFIG.baseURL,
      null,
      {
        params: {
          FUN: 'SEND_SINGLE',
          with_get: 'true',
          un: QUICKSEND_CONFIG.email,
          up: QUICKSEND_CONFIG.apiKey,
          senderID: QUICKSEND_CONFIG.senderID,
          msg: message,
          to: formattedMobile
        },
        headers: {
          'Authorization': `Basic ${Buffer.from(`${QUICKSEND_CONFIG.email}:${QUICKSEND_CONFIG.apiKey}`).toString('base64')}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    console.log('QuickSend API Response:', response.data);
    
    if (response.data && response.data.status === 'success') {
      console.log('SMS sent successfully');
      return true;
    } else {
      throw new Error(response.data.message || 'Failed to send SMS');
    }
  } catch (error) {
    console.error('QuickSend SMS Error:', error.response?.data || error.message);
    throw new Error(`Failed to send SMS: ${error.response?.data?.message || error.message}`);
  }
};


// Alternative method using POST with JSON body
const sendSmsOtpPost = async (mobile, otp) => {
  try {
    const cleanMobile = mobile.replace(/\D/g, '');
    const formattedMobile = cleanMobile.startsWith('94') 
      ? cleanMobile.substring(2) 
      : cleanMobile;
    
    console.log('Sending SMS via QuickSend POST to:', formattedMobile);

    const message = `Your Batticaloa-Adds verification code: ${otp}. Valid for 5 minutes.`;

    const response = await axios.post(
      `${QUICKSEND_CONFIG.baseURL}?FUN=SEND_SINGLE`,
      {
        senderID: QUICKSEND_CONFIG.senderID,
        to: formattedMobile,
        msg: message
      },
      {
        headers: {
          'Authorization': `Basic ${Buffer.from(`${QUICKSEND_CONFIG.email}:${QUICKSEND_CONFIG.apiKey}`).toString('base64')}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    console.log('QuickSend POST Response:', response.data);
    
    if (response.data && response.data.status === 'success') {
      console.log('SMS sent successfully via POST');
      return true;
    } else {
      throw new Error(response.data.message || 'Failed to send SMS');
    }

  } catch (error) {
    console.error('QuickSend POST Error:', error.response?.data || error.message);
    throw new Error(`Failed to send SMS: ${error.response?.data?.message || error.message}`);
  }
};

// Alternative method using QuickSend's simpler API (if available)
const sendSmsOtpAlternative = async (mobile, otp) => {
  try {
    const cleanMobile = mobile.replace(/\D/g, '');
    const formattedMobile = `94${cleanMobile.substring(cleanMobile.length - 9)}`;
    
    const message = `Your Batticaloa-Adds verification code: ${otp}. Valid for 5 minutes.`;

    // Alternative approach - adjust based on QuickSend's actual API
    const response = await axios.post(
      `${QUICKSEND_CONFIG.baseURL}/messages`,
      {
        phone: formattedMobile,
        text: message,
        from: QUICKSEND_CONFIG.senderId
      },
      {
        headers: {
          'Authorization': `Bearer ${QUICKSEND_CONFIG.apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('QuickSend SMS sent (alternative):', response.data);
    return true;
  } catch (error) {
    console.error('QuickSend Alternative Error:', error.response?.data || error.message);
    throw new Error(`Failed to send SMS: ${error.response?.data?.message || error.message}`);
  }
};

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
      { expiresIn: '1d' }
    );
    
    const userData = validUser.toObject();
    delete userData.password;
    delete userData.verifytoken;
    
    res.status(200).json({
      success: true,
      token,
      user: userData
    });
    
  } catch(error) {
    console.error('Signin error:', error); 
    next(error);
  }
}

export const requestOtp = async (req, res, next) => {
  const { mobile } = req.body;

  if (!mobile) {
    return next(errorHandler(400, 'Mobile number is required'));
  }

  try {
    let user = await User.findOne({ mobile });
    let isNewUser = false;

    // If user doesn't exist, create a new one with default package
    if (!user) {
      // Generate a temporary username based on mobile
      const tempUsername = `user_${mobile.replace(/\D/g, '').slice(-8)}`;
      
      user = new User({
        mobile,
        username: tempUsername,
        email: `${tempUsername}@temp.com`, // Temporary email
        // package will use default 'Full Package' from schema
        isVerified: false,
        // No password set for mobile-only authentication
      });
      
      isNewUser = true;
      console.log('Creating new user with mobile:', mobile);
    } else {
      console.log('Existing user found:', user._id);
    }

    // Generate OTP
    const otp = otpGenerator.generate(4, {
      digits: true,
      lowerCaseAlphabets: false,
      upperCaseAlphabets: false,
      specialChars: false
    });

    user.otp = otp;
    user.otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
    
    await user.save();

    // Send OTP via SMS
    try {
      await sendSmsOtp(mobile, otp);
      
      res.status(200).json({
        success: true,
        message: 'OTP sent via SMS',
        mobile: mobile.replace(/(\d{3})\d{4}(\d{3})/, '$1****$2'),
        isNewUser: isNewUser
      });
    } catch (smsError) {
      console.error('SMS sending failed:', smsError);
      return next(errorHandler(500, 'Failed to send OTP via SMS. Please try again.'));
    }

  } catch (error) {
    console.error('Request OTP error:', error);
    next(error);
  }
};

// Add a function to check balance (optional)
export const checkSmsBalance = async (req, res) => {
  try {
    const response = await axios.post(
      QUICKSEND_CONFIG.baseURL,
      null,
      {
        params: {
          FUN: 'CHECK_BALANCE',
          with_get: 'true',
          un: QUICKSEND_CONFIG.email,
          up: QUICKSEND_CONFIG.apiKey
        },
        headers: {
          'Authorization': `Basic ${Buffer.from(`${QUICKSEND_CONFIG.email}:${QUICKSEND_CONFIG.apiKey}`).toString('base64')}`
        }
      }
    );

    res.json({
      success: true,
      balance: response.data
    });
  } catch (error) {
    console.error('Balance check error:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to check balance'
    });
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

    // Clear OTP and mark user as verified
    user.otp = undefined;
    user.otpExpires = undefined;
    user.isVerified = true;
    await user.save();

    // Generate token with 7-day expiry
    const token = jwt.sign(
      { 
        id: user._id, 
        isAdmin: user.isAdmin,
        mobile: user.mobile
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' } // 7 days expiry as requested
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
      expiresIn: 7 * 24 * 60 * 60 // 7 days in seconds
    });

  } catch (error) {
    console.error('OTP Verification Error:', error);
    next(errorHandler(500, 'Internal server error during OTP verification'));
  }
};
export const requestMobileVerification = async (req, res) => {
  const { mobile } = req.body;
  
  const otp = Math.floor(1000 + Math.random() * 9000).toString();
  const otpExpires = new Date(Date.now() + 5 * 60 * 1000);

  try {
    const user = await User.findOneAndUpdate(
      { mobile },
      { otp, otpExpires },
      { 
        upsert: true,
        new: true,
        runValidators: false 
      }
    );

    await sendSmsOtp(mobile, otp);

    res.json({ 
      success: true, 
      message: "OTP sent",
      tempUserId: user._id
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to send OTP" });
  }
};

export const verifyMobileWithOtp = async (req, res) => {
  const { mobile, otp, tempUserId } = req.body;
  
  try {
    const query = tempUserId ? { _id: tempUserId } : { mobile };
    const user = await User.findOne(query);
    
    if (!user) {
      return res.status(400).json({ error: "Mobile number not found" });
    }
    
    if (user.otp !== otp || new Date() > user.otpExpires) {
      return res.status(400).json({ error: "Invalid or expired OTP" });
    }

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save({ validateBeforeSave: false });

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
      expiresIn: 7 * 24 * 60 * 60
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ 
      error: "Signup failed",
      message: error.message 
    });
  }
};