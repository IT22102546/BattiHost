import express from "express";
import {
  createPackage,
  getPackages,
  getPackage,
  updatePackage,
  deletePackage,
  getPopularPackages,
  getRecommendedPackages,
  getPackageByType 
} from "../controllers/package.controller.js";

const router = express.Router();

router.post("/", createPackage);
router.get("/", getPackages);
router.get("/popular", getPopularPackages);
router.get("/recommended", getRecommendedPackages);
router.get("/:id", getPackage);
router.put("/:id", updatePackage);
router.delete("/:id", deletePackage);
router.get("/type/:type", getPackageByType); 

export default router;