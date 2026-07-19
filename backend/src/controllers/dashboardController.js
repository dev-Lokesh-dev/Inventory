import mongoose from "mongoose";
import Category from "../models/Category.js";
import InventoryItem from "../models/InventoryItem.js";
import DispatchRecord from "../models/DispatchRecord.js";
import UserSettings from "../models/UserSettings.js";

export async function getDashboardSummary(req, res, next) {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);

    const settings = await UserSettings.findOne({ user: req.userId });
    const lowStockThreshold = settings?.lowStockThreshold ?? 10;

    const [totalCategories, stockAgg, lowStockItems, recentDispatches, categoryStats] =
      await Promise.all([
        Category.countDocuments({ user: req.userId }),

        InventoryItem.aggregate([
          { $match: { user: userId } },
          {
            $group: {
              _id: null,
              totalItems: { $sum: 1 },
              totalStock: { $sum: "$quantity" },
            },
          },
        ]),

        InventoryItem.find({
          user: req.userId,
          quantity: { $lte: lowStockThreshold },
        })
          .sort({ quantity: 1 })
          .limit(10)
          .populate("category", "name"),

        DispatchRecord.find({ user: req.userId })
          .sort({ dispatchDate: -1 })
          .limit(5),

        InventoryItem.aggregate([
          { $match: { user: userId } },
          {
            $group: {
              _id: "$category",
              itemCount: { $sum: 1 },
              totalStock: { $sum: "$quantity" },
            },
          },
        ]),
      ]);

    const categories = await Category.find({ user: req.userId }).sort({ createdAt: 1 });
    const statsByCategory = new Map(categoryStats.map((s) => [s._id.toString(), s]));

    const categoryCards = categories.map((c) => {
      const stat = statsByCategory.get(c._id.toString());
      return {
        id: c._id,
        name: c.name,
        isDefault: c.isDefault,
        itemCount: stat?.itemCount || 0,
        totalStock: stat?.totalStock || 0,
      };
    });

    return res.json({
      totalItems: stockAgg[0]?.totalItems || 0,
      totalCategories,
      totalStock: stockAgg[0]?.totalStock || 0,
      lowStockThreshold,
      lowStockItems: lowStockItems.map((i) => ({
        id: i._id,
        name: i.name,
        quantity: i.quantity,
        unit: i.unit,
        category: i.category ? { id: i.category._id, name: i.category.name } : null,
      })),
      recentDispatches: recentDispatches.map((d) => ({
        id: d._id,
        itemName: d.itemNameSnapshot,
        quantity: d.quantity,
        partyName: d.partyName,
        billNumber: d.billNumber,
        dispatchDate: d.dispatchDate,
      })),
      categoryCards,
    });
  } catch (err) {
    next(err);
  }
}
