import express from "express";
import { completeSignup, mobileSignin,requestMobileVerification,requestOtp, signin, signup, verifyMobileWithOtp, verifyOtp } from "../controllers/auth.controller.js";


const router = express.Router();

router.post("/signup",signup);
router.post("/signin",signin);
router.post("/mobile-signin",mobileSignin);
router.post("/request-otp", requestOtp);
router.post("/verify-otp", verifyOtp);

router.post("/request-mobile-verification", requestMobileVerification);
router.post("/verify-mobile-otp", verifyMobileWithOtp);
router.post("/complete-signup", completeSignup);




export default router;