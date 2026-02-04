import mongoose from "mongoose";

const PostSchema = new mongoose.Schema({
    user:{type:String,required:true, ref:"User" },
    content:{type:String},
    image_Urls:[{type:String}],
    post_type:{type:String,enum:["text","image","text_with_image"],required:true},
    likes_count:[{type:String,ref:"User" }],

},{timestamps:true,minimize:false});

const Post = mongoose.model("Post",PostSchema);

export default Post;