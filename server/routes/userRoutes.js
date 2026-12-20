import express from "express";
import {
  registerUser,
  authUser,
  allUsers,
  getCurrentUser,
  getUserById,
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").get(protect, allUsers);
router.route("/").post(registerUser);
router.post("/login", authUser);
router.get("/profile", protect, getCurrentUser);
router.get("/:id", protect, getUserById);

export default router;