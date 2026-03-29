import axios from "axios";

import { nanoid } from "nanoid";
import URL from "../models/url.model.js";

// ======================================
// Create a new short URL
// ======================================
export const createShortUrl = async (req, res) => {
  try {
    // Get values from request body
    const { originalUrl, customAlias, expiryInDays } = req.body;

    // Check if original URL is missing
    if (!originalUrl) {
      return res.status(400).json({
        message: "originalUrl is required",
      });
    }

    // Use custom alias if provided, otherwise generate random short id
    const shortId = customAlias || nanoid(6);

    // Check if the custom alias / short id already exists
    const existingUrl = await URL.findOne({ shortId });

    if (existingUrl) {
      return res.status(400).json({
        message: "Custom alias already exists. Try another one.",
      });
    }

    // Default: no expiry
    let expiresAt = null;

    // If expiryInDays is provided, calculate expiry date
    if (expiryInDays) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + Number(expiryInDays));
    }

    // Save new short URL in database
    const newUrl = await URL.create({
      originalUrl,
      shortId,
      expiresAt,
    });

    // Return response with generated short URL
    return res.status(201).json({
      message: "Short URL created successfully",
      data: newUrl,
      shortUrl: `http://127.0.0.1:${process.env.PORT || 5000}/${shortId}`,
    });
  } catch (error) {
    console.error("Create short URL error:", error.message);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ======================================
// Redirect user to original URL
// and track analytics data
// ======================================
export const redirectToOriginalUrl = async (req, res) => {
  try {
    // Get shortId from URL
    const { shortId } = req.params;

    // Find URL in database
    const url = await URL.findOne({ shortId });

    if (!url) {
      return res.status(404).json({
        message: "Short URL not found",
      });
    }

    // Check expiry
    if (url.expiresAt && new Date() > url.expiresAt) {
      return res.status(410).json({
        message: "This short URL has expired",
      });
    }

    // ============================
    // GET USER IP (cleaned)
    // ============================
    let ip =
      req.headers["x-forwarded-for"] ||
      req.socket.remoteAddress ||
      "unknown";

    if (ip.startsWith("::ffff:")) {
      ip = ip.replace("::ffff:", "");
    }

    // ============================
    // GEOIP API CALL
    // ============================
    let geoData = {};

    try {
      const response = await axios.get(
        `https://ipapi.co/${ip}/json/`
      );

      geoData = response.data;
    } catch (err) {
      console.log("GeoIP failed");
    }

    // ============================
    // UPDATE DATABASE
    // ============================
    url.clicks += 1;

    url.clickHistory.push({
      clickedAt: new Date(),
      ip,
      userAgent: req.headers["user-agent"] || "unknown",
      referrer: req.headers.referer || "direct",

      // Geo data
      city: geoData.city || "unknown",
      country: geoData.country_name || "unknown",
      latitude: geoData.latitude || null,
      longitude: geoData.longitude || null,
    });

    await url.save();

    console.log("click tracked:", {
      ip,
      city: geoData.city,
      country: geoData.country_name,
    });

    // Redirect user
    return res.redirect(302, url.originalUrl);

  } catch (error) {
    console.error("Redirect error:", error.message);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// ======================================
// Get analytics for one short URL
// ======================================
export const getUrlAnalytics = async (req, res) => {
  try {
    const { shortId } = req.params;

    const url = await URL.findOne({ shortId });

    if (!url) {
      return res.status(404).json({
        message: "Short URL not found",
      });
    }

    return res.status(200).json({
      originalUrl: url.originalUrl,
      shortId: url.shortId,
      totalClicks: url.clicks,
      expiresAt: url.expiresAt,
      clickHistory: url.clickHistory,
    });
  } catch (error) {
    console.error("Get analytics error:", error.message);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Get all URLs (for dashboard)
export const getAllUrls = async (req, res) => {
  try {
    const urls = await URL.find().sort({ createdAt: -1 });

    return res.status(200).json({
      count: urls.length,
      data: urls,
    });
  } catch (error) {
    console.error("Get URLs error:", error.message);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};