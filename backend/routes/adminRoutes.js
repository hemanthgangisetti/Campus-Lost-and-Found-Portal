
const express = require("express");
const router = express.Router();

const User = require("../models/User");
const Item = require("../models/item");
const Claim = require("../models/claim");
const protect = require("../middleware/auth");

// Admin dashboard statistics
router.get("/dashboard", protect, async (req, res) => {
  try {
    // Only admins can access this route
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }

    const totalUsers = await User.countDocuments();
    const totalItems = await Item.countDocuments();

    const lostItems = await Item.countDocuments({ type: "lost" });
    const foundItems = await Item.countDocuments({ type: "found" });

    const pendingClaims = await Claim.countDocuments({
      status: "pending"
    });

    const approvedClaims = await Claim.countDocuments({
      status: "approved"
    });

    const rejectedClaims = await Claim.countDocuments({
      status: "rejected"
    });

    res.json({
      success: true,
      dashboard: {
        totalUsers,
        totalItems,
        lostItems,
        foundItems,
        pendingClaims,
        approvedClaims,
        rejectedClaims
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});
// Get all reported items (Admin only)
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
// Delete an item (Admin only)
router.delete("/items/:id", protect, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found"
      });
    }

    await Claim.deleteMany({ item: item._id });
    await item.deleteOne();

    res.json({
      success: true,
      message: "Item deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get all registered users (Admin only)
router.get("/users", protect, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }

    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: users.length,
      users
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Delete a user (Admin only)
router.delete("/users/:id", protect, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }

    // Prevent admin from deleting their own account
    if (req.user.id === req.params.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own admin account"
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    await Claim.deleteMany({
      $or: [
        { claimedBy: user._id },
        { item: { $in: await Item.find({ reportedBy: user._id }).distinct("_id") } }
      ]
    });

    await Item.deleteMany({ reportedBy: user._id });
    await user.deleteOne();

    res.json({
      success: true,
      message: "User deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get all claims (Admin only)
router.get("/claims", protect, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }

    const claims = await Claim.find()
      .populate("item")
      .populate("claimedBy", "name email")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: claims.length,
      claims
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});
// Admin approve or reject a claim
router.put("/claims/:id", protect, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only."
      });
    }

    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected"
      });
    }

    const claim = await Claim.findById(req.params.id);

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Claim not found"
      });
    }

    claim.status = status;
    await claim.save();

    const item = await Item.findById(claim.item);

    if (item) {
      item.status = status === "approved" ? "claimed" : "open";
      await item.save();
    }

    res.json({
      success: true,
      message: `Claim ${status} successfully`,
      claim
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});
module.exports = router;
