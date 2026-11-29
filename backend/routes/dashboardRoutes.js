
const express = require("express");
const router = express.Router();

const User = require("../models/user");
const Item = require("../models/item");
const Claim = require("../models/claim");
const protect = require("../middleware/auth");

// ==========================================
// PUBLIC HOMEPAGE STATISTICS
// ==========================================

router.get("/stats", async (req, res) => {
  try {
    const totalItems = await Item.countDocuments();

    const lostItems = await Item.countDocuments({
      type: "lost"
    });

    const foundItems = await Item.countDocuments({
      type: "found"
    });

    res.json({
      success: true,
      totalItems,
      lostItems,
      foundItems
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// PUBLIC RECENTLY REPORTED ITEMS
// ==========================================

router.get("/recent", async (req, res) => {
  try {
    const recentItems = await Item.find()
      .select("name category description location date type image status createdAt")
      .sort({ createdAt: -1 })
      .limit(4);

    res.json({
      success: true,
      count: recentItems.length,
      items: recentItems
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// STUDENT DASHBOARD
// ==========================================

router.get("/", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password");

    const reportedItems = await Item.find({
      reportedBy: req.user.id
    }).sort({ createdAt: -1 });

    const submittedClaims = await Claim.find({
      claimedBy: req.user.id
    })
      .populate("item")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      user,
      reportedItems,
      submittedClaims,
      totalReportedItems: reportedItems.length,
      totalSubmittedClaims: submittedClaims.length
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// ADMIN: GET ALL REPORTED ITEMS
// ==========================================

router.get("/items", protect, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }

    const items = await Item.find()
      .populate("reportedBy", "name email")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: items.length,
      items
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
