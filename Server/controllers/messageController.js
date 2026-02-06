import fs from "fs";
import imageKit from "../config/imageKit.js";
import Message from "../models/message.js";

// create an empty onject to store ss event connections

const connections = {};

// controllers functions for the sse endpoint
export const sseController = (req, res) => {
  const { userId } = req.params;
  console.log("New client connected:", userId);

  // set ss header
  res.setHeader("content-type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");

  // add the client's response object to the connections object
  connections[userId] = res;
  // send an initial event to the client
  res.write("log:Connected to SSE Stream\n\n");
  // Handel client disconnections

  req.on("close", () => {
    // remove the client's response object from the connections array
    delete connections[userId];
    console.log("client disconnected");
  });
};

// send message

export const sendMessage = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { to_user_id, text } = req.body;
    const image = req.file;
    let media_url = "";
    let message_type = image ? "image" : "text";
    if (message_type === "image") {
      const fileBuffer = fs.readFileSync(image.path);
      const response = await imageKit.upload({
        file: fileBuffer,
        fileName: image.originalname,
      });
      media_url = imageKit.url({
        path: response.filePath,
        transformation: [
          { quality: "auto" },
          { format: "webp" },
          {
            width: "1280",
          },
        ],
      });
    }

    const message = await Message.create({
      from_user_id: userId,
      to_user_id,
      text,
      message_type,
      media_url,
    });
    res.json({ success: true, message });
    // send messge to_user_id using SSE

    const messageWithUserData = await Message.findById(message._id).populate(
      "from_user_id",
    );
    if (connections[to_user_id]) {
      connections[to_user_id].write(
        `data:${JSON.stringify(messageWithUserData)}\n\n`,
      );
    }
  } catch (error) {
    console.log(error);
    res.json({ sucess: false, message: error.message });
  }
};


// get chat message

export const getChatMessages=async(req,res)=>{
    try {
        const {userId}=req.auth();
        const{to_user_id}=req.body;

        const messages=await Message.find({
            $or:[{from_user_id:userId,to_user_id},
                {from_user_id:to_user_id,to_user_id:userId}
            ]
        }).sort({created_At:-1});
        // mark message as seen

        await Message.updateMany({from_user_id:to_user_id,to_user_id:userId},{seen:true})
        res.json({success:true,messages})

    } catch (error) {
        res.json({succes:false,message:error.message})
        
    }
}


// get user reacent messages

export const getUserRecentMessages=async(req,res)=>{
    try {
        const {userId}=req.auth();
        const messages= await Message.find({to_user_id:userId}).populate('from_user_id to_user_id').sort({created_At:-1});
        
        res.json({success:true,messages})
        
    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
        
    }
}
