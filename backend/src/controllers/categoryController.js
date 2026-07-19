import mongoose from "mongoose";
import Category from "../models/Category.js";
import InventoryItem from "../models/InventoryItem.js";

export async function listCategories(req, res, next) {
  try {
    const categories = await Category.find({ user: req.userId }).sort({
      createdAt: 1,
    });

    // Attach item count + total stock per category in one aggregation pass.
    // Aggregation pipelines don't auto-cast strings to ObjectId like normal
    // queries do, so we cast explicitly here.
    const stats = await InventoryItem.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.userId) } },
      {
        $group: {
          _id: "$category",
          itemCount: { $sum: 1 },
          totalStock: { $sum: "$quantity" },
        },
      },
    ]);

    const statsByCategory = new Map(
      stats.map((s) => [s._id.toString(), s])
    );

    const result = categories.map((c) => {
      const stat = statsByCategory.get(c._id.toString());
      return {
        id: c._id,
        name: c.name,
        isDefault: c.isDefault,
        itemCount: stat?.itemCount || 0,
        totalStock: stat?.totalStock || 0,
        createdAt: c.createdAt,
      };
    });

    return res.json({ categories: result });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Category name is required." });
    }

    const existing = await Category.findOne({
      user: req.userId,
      name: name.trim(),
    });
    if (existing) {
      return res.status(409).json({ message: "A category with this name already exists." });
    }

    const category = await Category.create({
      user: req.userId,
      name: name.trim(),
      isDefault: false,
    });

    return res.status(201).json({
      category: {
        id: category._id,
        name: category.name,
        isDefault: category.isDefault,
        itemCount: 0,
        totalStock: 0,
        createdAt: category.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function renameCategory(req, res, next) {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Category name is required." });
    }

    const category = await Category.findOne({ _id: req.params.id, user: req.userId });
    if (!category) {
      return res.status(404).json({ message: "Category not found." });
    }

    const duplicate = await Category.findOne({
      user: req.userId,
      name: name.trim(),
      _id: { $ne: category._id },
    });
    if (duplicate) {
      return res.status(409).json({ message: "A category with this name already exists." });
    }

    category.name = name.trim();
    await category.save();

    return res.json({ category: { id: category._id, name: category.name } });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const category = await Category.findOne({ _id: req.params.id, user: req.userId });
    if (!category) {
      return res.status(404).json({ message: "Category not found." });
    }

    const itemCount = await InventoryItem.countDocuments({
      user: req.userId,
      category: category._id,
    });

    if (itemCount > 0) {
      return res.status(409).json({
        message: `This category has ${itemCount} item${itemCount === 1 ? "" : "s"}. Move or delete them first.`,
      });
    }

    await category.deleteOne();
    return res.json({ message: "Category deleted." });
  } catch (err) {
    next(err);
  }
}
