import fs from "fs";
import imageKit from "../config/imageKit.js";
import Story from "../models/Story.js";
import User from "../models/User.js";
import { inngest } from "../inngest/index.js";
// add user to story 

export const addUserToStory = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { content ,media_type,background_color } = req.body;
    const media = req.file;
    let media_Urls = "";
// upload media to imagekit
    if (media_type==="image" || media_type==="video") {
      const filebuffer = fs.readFileSync(media.path);
      const response = await imageKit.upload({
        file: filebuffer,
        fileName: media.originalname,

      });
        media_Urls = response.url
      };
// create story
      
    const story = await Story.create({
      user: userId,
      content,
      media_Urls,
      media_type,
      background_color
    });
// schedule story deletion after 24 hours
await inngest.send({
    name:'app/story.delete',
    data:{
      storyId:story._id
    }
})
    res.json({ success: true});
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
}

// get stories

export const getStories = async (req, res) => {
  try {
    const { userId } = req.auth();
    const user= await User.findById(userId);
    // user connextions and following

    const userIds=[userId,...user.connections,...user.following];
    const stories = await Story.find({user:{$in:userIds}}).populate('user').sort({createdAt:-1});
    res.json({ success: true, stories });
  
}catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};