import { Inngest, step } from "inngest";
import sendEmail from "../config/nodemailer.js";
import Connection from "../models/Connection.js";
import Story from "../models/Story.js";
import Message from "../models/message.js";
import User from "../models/User.js";

// Create a client to send and receive events
export const inngest = new Inngest({ id: "Vibely" });

// Inngest feunction to save and receive events

const syncUserCreation = inngest.createFunction(
  { id: "sync-user-from-clerk" },
  { event: "clerk/user.created" },
  async ({ event }) => {
    // Function logic goes here

    const { email_addresses, first_name, last_name, id, image_url } =
      event.data;
    let username = email_addresses[0].email_address.split("@")[0];
    //    check avability of username
    const user = await User.findOne({ username });
    if (user) {
      username = username + Math.floor(Math.random() * 1000);
    }
    const userData = {
      _id: id,
      email: email_addresses[0].email_address,
      full_name: first_name + " " + last_name,
      profile_picture: image_url,
      username,
    };
    await User.create(userData);
  },
);

// Inngest function to update user data in database
const syncUserUpdation = inngest.createFunction(
  { id: "update-user-from-clerk" },
  { event: "clerk/user.updated" },
  async ({ event }) => {
    // Function logic goes here

    const { email_addresses, first_name, last_name, id, image_url } =
      event.data;
    const updateUserData = {
      email: email_addresses[0].email_address,
      full_name: first_name + " " + last_name,
      profile_picture: image_url,
    };
    await User.findByIdAndUpdate(id, updateUserData);
  },
);

// Inngest function to delete user data from database
const syncUserDeletion = inngest.createFunction(
  { id: "delete-user-from-clerk" },
  { event: "clerk/user.deleted" },
  async ({ event }) => {
    const { id } = event.data;
    await User.findByIdAndDelete(id);
  },
);

// inngest function to send reminder when a new connection request request is added

const sendConnectionRequestReminder = inngest.createFunction(
  { id: "send-connection-request-reminder" },
  { event: "connection.request.sent" },
  async ({ event, step }) => {
    const { connectionId } = event.data;
    await step.run("send-connection-request-email", async () => {
      const connection = await Connection.findById(connectionId).populate(
        "from_user_id to_user_id",
      );

      const subject = ` New Connection request`;
      const body = `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
    <h2> Hi ${connection.to_user_id.full_name},</h2>
    <p>You have a new connection request from ${connection.from_user_id.full_name}- @${connection.from_user_id.username}</p>
    <p>Click  <a href=${process.env.FRONTEND_URL}/connections" style="color:#10b981;"> here </a> to accept or reject the request </p>
    <br/>
    <p> Thanks,<br/>Vibely - Stay connected</p>
  </div>`;

      await sendEmail({
        to: connection.to_user_id.email,
        subject,
        body,
      });
    });
    const in24Hours = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await step.sleepUntil("wait-for-24-hours", in24Hours);

    await step.run("send-connection-request-reminder", async () => {
      const connection = await Connection.findById(connectionId).populate(
        "from_user_id to_user_id",
      );
      if (connection.status === "accepted")
        return {
          message: "Already accepted",
        };
      const subject = ` New Connection request`;
      const body = `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
    <h2> Hi ${connection.to_user_id.full_name},</h2>
    <p>You have a new connection request from ${connection.from_user_id.full_name}- @${connection.from_user_id.username}</p>
    <p>Click  <a href=${process.env.FRONTEND_URL}/connections" style="color:#10b981;"> here </a> to accept or reject the request </p>
    <br/>
    <p> Thanks,<br/>Vibely - Stay connected</p>
  </div>`;

      await sendEmail({
        to: connection.to_user_id.email,
        subject,
        body,
      });
      return {
        message: "Reminder email sent successfully",
      };
    });
  },
);

//  inngest function to delete story after 24 hours

const deleteStory = inngest.createFunction(
  { id: "story-delete" },
  { event: "app/story.delete" },
  async ({ event, step }) => {
    const { storyId } = event.data;
    const in24Hours = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await step.sleepUntil("wait-for-24-hours", in24Hours);
    await step.run("delete-story", async () => {
      await Story.findByIdAndDelete(storyId);
      return { message: "Story deleted successfully" };
    });
  },
);

// send notificatio of unseen Messages

const sendNotificationOfUnseenMessages = inngest.createFunction(
  { id: "send-unseen-message-notification"},
  {cron: "TZ=America/New_York 0 9 * * *"}, //every day 9Am 
async({step})=>{
  const messages=await Message.find({seen:false}).populate('to_user_id');
  const unseenCount={}
  messages.map(message=>{
    unseenCount[message.to_user_id._id]=(unseenCount[message.to_user_id._id]||0)+1;
  })
  for(const userId in unseenCount){
    const user= await User.findById(userId);
    const subject =`You Have ${unseenCount[userId]} unseen Messages`;
    const body= `<div style="font-family: Arial, sans-serif; padding: 20px;">
    <h2> Hi ${user.full_name},</h2>
    <p>You have  ${unseenCount[userId]} unseen Messages</p>
    <p>Click  <a href=${process.env.FRONTEND_URL}/messages" style="color:#10b981;"> here </a> to view them </p>
    <br/>
    <p> Thanks,<br/>Vibely - Stay connected</p>
  </div>`;

  await sendEmail({
    to:user.email,
    subject,
    body
  })
  }
  return {message:"Notification Sent."}


}


);

// Create an empty array where we'll export future Inngest functions
export const functions = [
  syncUserCreation,
  syncUserUpdation,
  syncUserDeletion,
  sendConnectionRequestReminder,
  deleteStory,
  sendNotificationOfUnseenMessages
];
