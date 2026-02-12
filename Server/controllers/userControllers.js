import User from "../models/User.js";
import fs from "fs";
import imageKit from "../config/imageKit.js";
import Connection from "../models/Connection.js";
import Post from "../models/Post.js";
import { inngest } from "../inngest/index.js";

// Get user data using userid
export const getUserData = async (req, res) => {
  try {
    const { userId } = req.auth();
    const user = await User.findById(userId);
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }
    res.json({ success: true, user });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

// Update user data

export const updateUserData = async (req, res) => {
  try {
    const { userId } = await req.auth();
    let { username, bio, location, full_name } = req.body;

    const tempUser = await User.findById(userId);
    !username && (username = tempUser.username);
    if (tempUser.username !== username) {
      const existingUser = await User.findOne({ username });
      if (existingUser) {
        // we will not change the username if it is already taken

        username = tempUser.username;
      }
    }

    const updatedData = {
      username,
      bio,
      location,
      full_name,
    };

    const profile = req.files.profile && req.files.profile[0];
    const cover = req.files.cover && req.files.cover[0];

    if (profile) {
      const buffer = fs.readFileSync(profile.path);
      const response = await imageKit.upload({
        file: buffer,
        fileName: profile.originalname,
      });

      const url = imageKit.url({
        path: response.filePath,
        transformation: [
          {
            quality: "auto",
          },
          { format: "webp" },
          { width: "512" },
        ],
      });
      updatedData.profile_picture = url;
    }

    if (cover) {
      const buffer = fs.readFileSync(cover.path);
      const response = await imageKit.upload({
        file: buffer,
        fileName: cover.originalname,
      });

      const url = imageKit.url({
        path: response.filePath,
        transformation: [
          {
            quality: "auto",
          },
          { format: "webp" },
          { width: "1280" },
        ],
      });
      updatedData.cover_photo = url;
    }

    const user = await User.findByIdAndUpdate(userId, updatedData, {
      new: true,
    });
    res.json({ success: true, user, message: "Profile updated successfully" });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

// Find user using username ,email location  name
// discover users
export const discoverUser = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { input } = req.body;

    if (!input || input.trim() === "") {
      return res.json({ success: true, users: [] });
    }

    const allusers = await User.find({
      $or: [
        { username: { $regex: input.trim(), $options: "i" } },
        { full_name: { $regex: input.trim(), $options: "i" } },
        { location: { $regex: input.trim(), $options: "i" } },
        { email: { $regex: input.trim(), $options: "i" } },
      ],
    });

    const filteredUsers = allusers.filter(
      (user) => user._id.toString() !== userId
    );

    res.json({ success: true, users: filteredUsers });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};


// follow user

export const followUser = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.body;

    const user = await User.findById(userId);
    if (user.following.includes(id)) {
      return res.json({
        success: false,
        message: "You are already following this user",
      });
    }
    user.following.push(id);
    await user.save();
    const touser = await User.findById(id);
    touser.followers.push(userId);
    await touser.save();
    res.json({ success: true, message: "Now you are following this user" });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

// unfollow user
export const unfollowUser = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.body;
    const user = await User.findById(userId);
    user.following = user.following.filter((user) => user !== id);
    await user.save();

    const touser = await User.findById(id);
    touser.followers = touser.followers.filter((user) => user !== userId);
    await touser.save();
    res.json({
      success: true,
      message: "Now you are Unfollow this User ",
    });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

// send connection request

export const sendConnectionRequest = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.body;

    // Check if user has sent more than 20 connection requets in the last 24 hrs
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const connectionRequest = await Connection.find({
      from_user_id: userId,
      created_at: { $gt: last24Hours },
    });

    if (connectionRequest.length >= 20) {
      return res.json({
        success: false,
        message:
          "You have sent more than 20 connection requests in the last 24 hours",
      });
    }

    // check if user are already connectd

    const connection = await Connection.findOne({
      $or: [
        { from_user_id: userId, to_user_id: id },
        { from_user_id: id, to_user_id: userId },
      ],
    });
    if (!connection) {
     const newconnection = await Connection.create({
        from_user_id: userId,
        to_user_id: id,
      });
await inngest.send({
        name: "app/connection-request",
        data: {
          connectionId: newconnection._id
        }
      });

      return res.json({
        success: true,
        message: "Connection request sent successfully",
      });
    } else if (connection && connection.status === "accepted") {
      return res.json({
        success: false,
        message: "You are already connected with this user",
      });
    }
    return res.json({ success: false, message: "Connection request pending " });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

//   get user connections

export const getUserConnection = async (req, res) => {
  try {
    const { userId } = req.auth();
    const user = await User.findById(userId).populate(
      "connections followers following",
    );
    const connections = user.connections;
    const followers = user.followers;
    const following = user.following;
    const pendingConnections = (
      await Connection.find({ to_user_id: userId, status: "pending" }).populate(
        "from_user_id",
      )
    ).map((connection) => connection.from_user_id);
    res.json({
      success: true,
      connections,
      followers,
      following,
      pendingConnections,
    });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

//   Accecpt connection request

export const acceptConnectionRequest = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.body;
    const connection = await Connection.findOne({
      from_user_id: id,
      to_user_id: userId,
    });
    if (!connection) {
      return res.json({
        success: false,
        message: "Connection request not found",
      });
    }
    const user = await User.findById(userId);
    user.connections.push(id);
    await user.save();

    const toUser = await User.findById(id);
    toUser.connections.push(userId);
    await toUser.save();

    connection.status = "accepted";
    await connection.save();
    res.json({ success: true, message: "Connection request accepted" });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};


// get user profile

export const getUserProfile = async (req, res) => {
  try {
    const {profileId} = req.body;
    const profile = await User.findById(profileId);
    if(!profile){
      return res.json({success:false,message:"profile not found"});
    }
    const posts=await Post.find({user:profileId}).populate('user');
    res.json({success:true,profile,posts});
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};
