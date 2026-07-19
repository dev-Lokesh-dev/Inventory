import mongoose from "mongoose";
import InventoryItem from "../models/InventoryItem.js";
import DispatchRecord from "../models/DispatchRecord.js";
import { escapeRegex } from "../utils/escapeRegex.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const serialize = (d) => ({
  id: d._id,
  item: d.item,
  itemName: d.itemNameSnapshot,
  quantity: d.quantity,
  partyName: d.partyName,
  billNumber: d.billNumber,
  dispatchDate: d.dispatchDate,
  checkedBy: d.checkedBy,
  notes: d.notes,
  stockRemainingAfter: d.stockRemainingAfter,
  createdAt: d.createdAt,
});

export async function createDispatch(req, res, next) {
  try {
    const { item, quantity, partyName, billNumber, dispatchDate, checkedBy, notes } = req.body;

    if (!item || !isValidId(item)) {
      return res.status(400).json({ message: "Choose a valid item." });
    }
    const qty = Number(quantity);
    if (!qty || Number.isNaN(qty) || qty <= 0) {
      return res.status(400).json({ message: "Quantity must be greater than 0." });
    }
    if (!partyName || !partyName.trim()) {
      return res.status(400).json({ message: "Party name is required." });
    }
    if (!billNumber || !billNumber.trim()) {
      return res.status(400).json({ message: "Bill number is required." });
    }

    const existingItem = await InventoryItem.findOne({ _id: item, user: req.userId });
    if (!existingItem) {
      return res.status(404).json({ message: "Item not found." });
    }

    // Atomic conditional decrement: only succeeds if enough stock remains,
    // which closes the race window between checking and updating stock and
    // guarantees quantity can never go negative.
    const updatedItem = await InventoryItem.findOneAndUpdate(
      { _id: item, user: req.userId, quantity: { $gte: qty } },
      { $inc: { quantity: -qty } },
      { new: true }
    );

    if (!updatedItem) {
      return res.status(409).json({
        message: `Not enough stock. Only ${existingItem.quantity} ${existingItem.unit} available.`,
      });
    }

    const record = await DispatchRecord.create({
      user: req.userId,
      item: updatedItem._id,
      itemNameSnapshot: updatedItem.name,
      quantity: qty,
      partyName: partyName.trim(),
      billNumber: billNumber.trim(),
      dispatchDate: dispatchDate ? new Date(dispatchDate) : new Date(),
      checkedBy: checkedBy?.trim() || "",
      notes: notes?.trim() || "",
      stockRemainingAfter: updatedItem.quantity,
    });

    return res.status(201).json({ dispatch: serialize(record), remainingStock: updatedItem.quantity });
  } catch (err) {
    next(err);
  }
}

export async function listDispatches(req, res, next) {
  try {
    const {
      search = "",
      item = "",
      itemName = "",
      partyName = "",
      billNumber = "",
      from = "",
      to = "",
      page = "1",
      limit = "10",
    } = req.query;

    const filter = { user: req.userId };

    if (item && isValidId(item)) filter.item = item;
    if (itemName.trim()) filter.itemNameSnapshot = new RegExp(escapeRegex(itemName.trim()), "i");
    if (partyName.trim()) filter.partyName = new RegExp(escapeRegex(partyName.trim()), "i");
    if (billNumber.trim()) filter.billNumber = new RegExp(escapeRegex(billNumber.trim()), "i");

    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ itemNameSnapshot: rx }, { partyName: rx }, { billNumber: rx }];
    }

    if (from || to) {
      filter.dispatchDate = {};
      if (from) filter.dispatchDate.$gte = new Date(from);
      if (to) filter.dispatchDate.$lte = new Date(to);
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [records, total] = await Promise.all([
      DispatchRecord.find(filter).sort({ dispatchDate: -1 }).skip(skip).limit(limitNum),
      DispatchRecord.countDocuments(filter),
    ]);

    return res.json({
      dispatches: records.map(serialize),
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

export async function getDispatch(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Dispatch record not found." });
    }
    const record = await DispatchRecord.findOne({ _id: req.params.id, user: req.userId });
    if (!record) {
      return res.status(404).json({ message: "Dispatch record not found." });
    }
    return res.json({ dispatch: serialize(record) });
  } catch (err) {
    next(err);
  }
}
