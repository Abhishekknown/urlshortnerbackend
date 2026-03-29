import mongoose from "mongoose";

const urlSchema = new mongoose.Schema(
  {
    // The original long URL
    originalUrl: {
      type: String,
      required: true,
    },

    // The short unique id like "abc123"
    shortId: {
      type: String,
      required: true,
      unique: true,
    },

    // Total number of times this short link was visited
    clicks: {
      type: Number,
      default: 0,
    },

    // Optional expiry date for the short URL
    expiresAt: {
      type: Date,
      default: null,
    },

    // Array to store detailed click info
    clickHistory: [
  {
    clickedAt: {
      type: Date,
      default: Date.now,
    },
    ip: String,
    userAgent: String,
    referrer: String,

    // 👇 ADD THESE
    city: String,
    country: String,
    latitude: Number,
    longitude: Number,
  },
],
  },
  { timestamps: true }
);

const URL = mongoose.model("URL", urlSchema);

export default URL;