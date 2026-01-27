import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import authRoute from "./routes/auth.route.js";
import advertisementRoute from "./routes/advertisement.route.js";
import digitaladvertisementRoute from "./routes/digitalAdvertisement.route.js";
import bodyParser from "body-parser";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import notificationRoutes from "./routes/notification.routes.js";
import bugreportsRoutes from "./routes/bugReport.route.js";
import dutyRoute from "./routes/duty.route.js";
import packageRoute from "./routes/package.route.js";
import bannerAdRoutes from "./routes/bannerAd.route.js";
import refundRoutes from "./routes/refund.route.js";
import dataExtractRoute from "./routes/dataExtract.route.js";


dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

mongoose.connect(process.env.MONGO).then(() => {
    console.log('Connected to MongoDB');
}).catch((err) => {
    console.log(err);
});

const app = express();

// ? SERVER PATH: Use relative path that works on any server
const uploadsPath = path.resolve(__dirname, '../uploads');

// Ensure uploads directory exists
if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
    console.log(`Created uploads directory at: ${uploadsPath}`);
}

// Enhanced CORS configuration
const allowedOrigins = [
  'https://admin.battiads.com',
  'https://bc.battiads.com',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173'
];

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, postman)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.log(`CORS blocked for origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With',
    'Accept',
    'Origin',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers'
  ],
  preflightContinue: false,
  optionsSuccessStatus: 204
};

// Apply CORS middleware before other middleware
app.use(cors(corsOptions));

// Handle preflight requests explicitly
app.options('*', cors(corsOptions));

// Other middleware configuration
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));
app.use(express.json());
app.use(cookieParser());

// Serve static files from uploads directory
app.use('/uploads', express.static(uploadsPath));

console.log(`Serving static files from: ${uploadsPath}`);

// Add CORS headers manually for static files
app.use('/uploads', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  next();
});

// Your existing debug routes...
app.get('/verify-file/:filename', (req, res) => {
  const filePath = path.join(uploadsPath, req.params.filename);
  
  const exists = fs.existsSync(filePath);
  console.log(`Verifying: ${filePath}`);
  console.log(`Exists: ${exists}`);

  res.json({
    requested: req.params.filename,
    absolutePath: filePath,
    exists: exists,
    filesInDirectory: fs.readdirSync(uploadsPath)
  });
});

// Debug uploads directory
app.get('/debug-uploads', (req, res) => {
  const uploadsPath = path.resolve(__dirname, 'uploads');
  
  res.json({
    uploadsDirectory: uploadsPath,
    directoryExists: fs.existsSync(uploadsPath),
    filesInUploads: fs.readdirSync(uploadsPath),
    currentDirectory: process.cwd(),
    __dirname: __dirname
  });
});

// Test if static files are being served
app.get('/test-static', (req, res) => {
  const testFile = path.join(uploadsPath, 'ad-1761289487008-676323158.jpeg');
  const exists = fs.existsSync(testFile);
  
  res.json({
    testFile,
    exists,
    canBeRead: exists ? fs.statSync(testFile).isFile() : false,
    fileSize: exists ? fs.statSync(testFile).size : 0
  });
});

// Enhanced static file serving with logging
app.use('/uploads', (req, res, next) => {
  console.log(`?? Static file request: ${req.originalUrl}`);
  console.log(`?? Looking for file: ${path.join(uploadsPath, req.path)}`);
  next();
}, express.static(uploadsPath, {
  setHeaders: (res, path) => {
    res.set('Access-Control-Allow-Origin', '*');
  }
}));

// Fallback route for images that aren't found by static middleware
app.get('/uploads/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(uploadsPath, filename);
  
  console.log(`?? Manual file request: ${filename}`);
  console.log(`?? Full path: ${filePath}`);
  console.log(`?? File exists: ${fs.existsSync(filePath)}`);
  
  if (!fs.existsSync(filePath)) {
    console.log(`? File not found: ${filename}`);
    return res.status(404).json({ 
      success: false, 
      message: 'File not found',
      requested: filename,
      availableFiles: fs.readdirSync(uploadsPath).slice(0, 10) // First 10 files
    });
  }
  
  // Set proper content type
  const ext = path.extname(filename).toLowerCase();
  const contentTypes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif'
  };
  
  res.setHeader('Content-Type', contentTypes[ext] || 'application/octet-stream');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=86400'); // 1 day cache
  
  // Stream the file
  const fileStream = fs.createReadStream(filePath);
  fileStream.pipe(res);
  
  fileStream.on('error', (error) => {
    console.error('Error streaming file:', error);
    res.status(500).json({ success: false, message: 'Error serving file' });
  });
});

// Routes
app.use("/api/auth", authRoute);
app.use("/api/advertisements", advertisementRoute);

import userRoute from "./routes/user.route.js";
app.use("/api/users", userRoute);

app.use("/api/digitaladvertisements", digitaladvertisementRoute);
app.use("/api/notifications", notificationRoutes);
app.use("/api/bugreports", bugreportsRoutes);
app.use("/api/duties", dutyRoute);
app.use("/api/packages", packageRoute);
app.use("/api/banner-ads", bannerAdRoutes);
app.use("/api/refund", refundRoutes);
app.use("/api/data-extract", dataExtractRoute);
app.use("/api/notifications", notificationRoutes);


app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "Backend is running successfully!" });
});

// Error handling middleware
app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';
    console.error(`Error: ${statusCode} - ${message}`);
    console.error(err.stack);
    
    // Ensure CORS headers are present even in error responses
    res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.header('Access-Control-Allow-Credentials', 'true');
    
    return res.status(statusCode).json({
        success: false,
        message,
        statusCode
    });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Uploads directory: ${uploadsPath}`);
    console.log(`Current directory: ${__dirname}`);
    console.log(`Allowed CORS origins: ${allowedOrigins.join(', ')}`);
});