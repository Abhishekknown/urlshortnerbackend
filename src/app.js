import express from "express";
import cors from "cors";
import {
  createShortUrl,
  redirectToOriginalUrl,
  getAllUrls,
  getUrlAnalytics
} from "./controllers/url.controller.js";

const app = express();

app.use(cors());
app.use(express.json());
app.set("trust proxy", true);

// Health check route
app.get("/", (req, res) => {
  res.send("API is running");
});

// Create a short URL
app.post("/api/shorten", createShortUrl);

// Get all saved URLs
app.get("/api/urls", getAllUrls);

// Get analytics for a single short URL
app.get("/api/analytics/:shortId", getUrlAnalytics);

// Redirect using short URL
app.get("/:shortId", redirectToOriginalUrl);

export default app;