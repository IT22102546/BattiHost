// routes/refund.route.js
import express from "express";
import { processRefund } from "../controllers/refund.controller.js";

const router = express.Router();

router.post("/process-refund", processRefund);

export default router;