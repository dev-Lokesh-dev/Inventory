import mongoose from "mongoose";
import InventoryItem from "../models/InventoryItem.js";
import Category from "../models/Category.js";
import { escapeRegex } from "../utils/escapeRegex.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const serialize = (item) => ({
  id: item._id,
  name: item.name,
  category: item.category
    ? { id: item.category._id, name: item.category.name }
    : null,
  quantity: item.quantity,
  unit: item.unit,
  serialNumbers: item.serialNumbers,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

export async function listItems(req, res, next) {
  try {
    const {
      search = "",
      category = "",
      page = "1",
      limit = "10",
      sortBy = "updatedAt",
      sortDir = "desc",
    } = req.query;

    const filter = { user: req.userId };

    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ name: rx }, { serialNumbers: rx }, { unit: rx }];
    }

    if (category && isValidId(category)) {
      filter.category = category;
    }

    const allowedSort = ["updatedAt", "createdAt", "name", "quantity"];
    const sortField = allowedSort.includes(sortBy) ? sortBy : "updatedAt";
    const sortOrder = sortDir === "asc" ? 1 : -1;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      InventoryItem.find(filter)
        .populate("category", "name")
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limitNum),
      InventoryItem.countDocuments(filter),
    ]);

    return res.json({
      items: items.map(serialize),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getItem(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Item not found." });
    }
    const item = await InventoryItem.findOne({
      _id: req.params.id,
      user: req.userId,
    }).populate("category", "name");

    if (!item) {
      return res.status(404).json({ message: "Item not found." });
    }
    return res.json({ item: serialize(item) });
  } catch (err) {
    next(err);
  }
}

async function assertCategoryOwnership(categoryId, userId) {
  if (!isValidId(categoryId)) return false;
  const category = await Category.findOne({ _id: categoryId, user: userId });
  return !!category;
}

export async function createItem(req, res, next) {
  try {
    const { name, category, quantity, unit, serialNumbers } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Item name is required." });
    }
    if (!(await assertCategoryOwnership(category, req.userId))) {
      return res.status(400).json({ message: "Choose a valid category." });
    }
    if (quantity === undefined || Number.isNaN(Number(quantity)) || Number(quantity) < 0) {
      return res.status(400).json({ message: "Quantity must be a number of 0 or more." });
    }

    const item = await InventoryItem.create({
      user: req.userId,
      name: name.trim(),
      category,
      quantity: Number(quantity),
      unit: unit?.trim() || "pcs",
      serialNumbers: Array.isArray(serialNumbers)
        ? serialNumbers.map((s) => String(s).trim()).filter(Boolean)
        : [],
    });

    await item.populate("category", "name");
    return res.status(201).json({ item: serialize(item) });
  } catch (err) {
    next(err);
  }
}

export async function updateItem(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Item not found." });
    }

    const item = await InventoryItem.findOne({ _id: req.params.id, user: req.userId });
    if (!item) {
      return res.status(404).json({ message: "Item not found." });
    }

    const { name, category, quantity, unit, serialNumbers } = req.body;

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ message: "Item name is required." });
      }
      item.name = name.trim();
    }

    if (category !== undefined) {
      if (!(await assertCategoryOwnership(category, req.userId))) {
        return res.status(400).json({ message: "Choose a valid category." });
      }
      item.category = category;
    }

    if (quantity !== undefined) {
      if (Number.isNaN(Number(quantity)) || Number(quantity) < 0) {
        return res.status(400).json({ message: "Quantity must be a number of 0 or more." });
      }
      item.quantity = Number(quantity);
    }

    if (unit !== undefined) {
      item.unit = unit.trim() || "pcs";
    }

    if (serialNumbers !== undefined) {
      item.serialNumbers = Array.isArray(serialNumbers)
        ? serialNumbers.map((s) => String(s).trim()).filter(Boolean)
        : [];
    }

    await item.save();
    await item.populate("category", "name");
    return res.json({ item: serialize(item) });
  } catch (err) {
    next(err);
  }
}

export async function deleteItem(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Item not found." });
    }
    const item = await InventoryItem.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });
    if (!item) {
      return res.status(404).json({ message: "Item not found." });
    }
    return res.json({ message: "Item deleted." });
  } catch (err) {
    next(err);
  }
}
