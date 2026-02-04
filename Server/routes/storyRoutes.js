import express from "express";
import { upload } from "../config/multer.js";
import { protect } from "../middleware/auth.js";
import { addUserToStory, getStories } from "../controllers/storyControllers.js";

const storyRouter = express.Router();

storyRouter.post('/create',upload.single('media'),protect,addUserToStory);
storyRouter.get('/get',protect,getStories);

export default storyRouter;