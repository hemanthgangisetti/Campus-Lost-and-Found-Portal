
const express = require("express");
const router = express.Router();

const Claim = require("../models/claim");
const Item = require("../models/item");
const protect = require("../middleware/auth");

// Submit a claim for an item
router.post("/:itemId", protect, async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a claim message"
      });
    }

    const item = await Item.findById(req.params.itemId);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found"
      });
    }

    if (item.status !== "open") {
      return res.status(400).json({
        success: false,
        message: "This item is not available for claiming"
      });
    }

    if (item.reportedBy.toString() === req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot claim your own item"
      });
    }

    const existingClaim = await Claim.findOne({
      item: item._id,
      claimedBy: req.user.id,
      status: "pending"
    });

    if (existingClaim) {
      return res.status(400).json({
        success: false,
        message: "You already have a pending claim for this item"
      });
    }

    const claim = await Claim.create({
      item: item._id,
      claimedBy: req.user.id,
      message
    });

    res.status(201).json({
      success: true,
      message: "Claim submitted successfully",
      claim
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get claims submitted by the logged-in user
router.get("/my", protect, async (req, res) => {
  try {
    const claims = await Claim.find({
      claimedBy: req.user.id
    })
      .populate("item")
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

// Review claims for an item (owner or admin only)
router.get("/item/:itemId", protect, async (req, res) => {
  try {
    const item = await Item.findById(req.params.itemId);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found"
      });
    }

    const isOwner = item.reportedBy.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to view these claims"
      });
    }

    const claims = await Claim.find({ item: item._id })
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

// Approve or reject a claim (item owner or admin only)
router.put("/:claimId/review", protect, async (req, res) => {
  try {
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected"
      });
    }

    const claim = await Claim.findById(req.params.claimId);

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Claim not found"
      });
    }

    const item = await Item.findById(claim.item);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found"
      });
    }

    const isOwner = item.reportedBy.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to review this claim"
      });
    }

    if (claim.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "This claim has already been reviewed"
      });
    }

    claim.status = status;
    await claim.save();

    if (status === "approved") {
      item.status = "claimed";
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
