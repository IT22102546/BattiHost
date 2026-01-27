import express from 'express';
import { getExtractData, getExtractStats } from '../controllers/dataExtract.controller.js';
import { verifyToken } from '../utils/verifyUser.js';

const router = express.Router();

// Get extract statistics
router.get('/stats',  getExtractStats);

// Extract data
router.get('/data',  getExtractData);

export default router;