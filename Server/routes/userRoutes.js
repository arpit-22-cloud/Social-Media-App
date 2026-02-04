import express from "express";
import {
  getUserData,
  updateUserData,
  followUser,
  unfollowUser,
  discoverUser,
  sendConnectionRequest,
  acceptConnectionRequest,
  getUserConnection,
  getUserProfile,
} from "../controllers/userControllers.js";
import { protect } from "../middleware/auth.js";
import { upload } from "../config/multer.js";
import { getUserRecentMessages } from "../controllers/messageController.js";

const userRouter = express.Router();



userRouter.post(
  "/update",
  upload.fields([
    { name: "profile", maxCount: 1 },
    { name: "cover", maxCount: 1 },
  ]),
  protect,
  updateUserData,
);
userRouter.get("/data", protect, getUserData);
userRouter.post("/discover", protect, discoverUser);
userRouter.post("/follow", protect, followUser);
userRouter.post("/unfollow", protect, unfollowUser);
userRouter.post("/connect", protect, sendConnectionRequest);
userRouter.post("/accept", protect, acceptConnectionRequest);
userRouter.post("/connections", protect, getUserConnection);
userRouter.post("/profiles", protect,getUserProfile);
userRouter.get("/recent-messages", protect,getUserRecentMessages);

export default userRouter;
