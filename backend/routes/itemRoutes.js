
const express = require("express");
const Item = require("../models/item");
const protect = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

// ======================================
// CREATE A LOST OR FOUND ITEM
// Supports image uploading
// ======================================

router.post("/", protect, upload.single("image"), async (req, res) => {
  try {
    const {
      name,
      category,
      description,
      location,
      date,
      type
    } = req.body;

    if (!name || !category || !description || !location || !date || !type) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields"
      });
    }

    const imagePath = req.file
      ? `/uploads/${req.file.filename}`
      : "";

    const item = await Item.create({
      name,
      category,
      description,
      location,
      date,
      type,
      image: imagePath,
      reportedBy: req.user.id
    });

    res.status(201).json({
      success: true,
      message: "Item reported successfully",
      item
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ======================================
// GET ALL ITEMS WITH SEARCH AND FILTERS
// ======================================

router.get("/", async (req, res) => {
  try {
    const { search, category, type } = req.query;

    const filter = {};

    if (search) {
      filter.name = { $regex: search, $options: "i" };
    }

    if (category) filter.category = category;
    if (type) filter.type = type;

    const items = await Item.find(filter)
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

// ======================================
// GET ONE ITEM BY ID
// ======================================

router.get("/:id", async (req, res) => {
  try {
    const item = await Item.findById(req.params.id)
      .populate("reportedBy", "name email");

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found"
      });
    }

    res.json({
      success: true,
      item
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ======================================
// UPDATE AN ITEM
// Supports replacing its image
// ======================================

router.put("/:id", protect, upload.single("image"), async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found"
      });
    }

    if (item.reportedBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot update this item"
      });
    }

    const allowedFields = [
      "name",
      "category",
      "description",
      "location",
      "date",
      "type",
      "status"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        item[field] = req.body[field];
      }
    });

    if (req.file) {
      item.image = `/uploads/${req.file.filename}`;
    }

    await item.save();

    res.json({
      success: true,
      message: "Item updated successfully",
      item
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ======================================
// DELETE AN ITEM
// ======================================

router.delete("/:id", protect, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found"
      });
    }

    if (item.reportedBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete this item"
      });
    }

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

module.exports = router;
