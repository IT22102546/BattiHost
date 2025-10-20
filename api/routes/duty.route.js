import express from "express";
import { createDuty, deleteDuty, getActiveDuties, getDuties, getDuty, updateDuty } from "../controllers/duty.controller.js";


const router = express.Router();

router.post("/", createDuty);
router.get("/", getDuties);
router.get("/:id", getDuty);
router.put("/:id", updateDuty);
router.delete("/:id", deleteDuty);
router.get("/active", getActiveDuties);

export default router;