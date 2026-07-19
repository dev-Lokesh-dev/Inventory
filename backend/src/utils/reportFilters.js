import mongoose from "mongoose";
import { escapeRegex } from "./escapeRegex.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Reads report filter query params and returns everything the report
 * controllers need: a Mongo filter for InventoryItem, a Mongo filter for
 * DispatchRecord (categories resolve to a set of item ids first, since
 * dispatch records don't store category directly), and a human-readable
 * summary of which filters are active (shown on the PDF).
 */
export async function parseReportFilters(query, userId, InventoryItem) {
  const {
    categories = "",
    minQuantity = "",
    maxQuantity = "",
    from = "",
    to = "",
    lowStockOnly = "",
    partyName = "",
    billNumber = "",
  } = query;

  const categoryIds = categories
    .split(",")
    .map((c) => c.trim())
    .filter((c) => c && isValidId(c));

  const itemFilter = { user: userId };
  const dispatchFilter = { user: userId };
  const activeLabels = [];

  if (categoryIds.length > 0) {
    itemFilter.category = { $in: categoryIds };
    activeLabels.push(`${categoryIds.length} categor${categoryIds.length === 1 ? "y" : "ies"}`);

    const matchingItemIds = await InventoryItem.find({
      user: userId,
      category: { $in: categoryIds },
    }).distinct("_id");
    dispatchFilter.item = { $in: matchingItemIds };
  }

  const min = minQuantity !== "" ? Number(minQuantity) : null;
  const max = maxQuantity !== "" ? Number(maxQuantity) : null;
  if (min !== null && !Number.isNaN(min)) {
    itemFilter.quantity = { ...itemFilter.quantity, $gte: min };
    activeLabels.push(`qty \u2265 ${min}`);
  }
  if (max !== null && !Number.isNaN(max)) {
    itemFilter.quantity = { ...itemFilter.quantity, $lte: max };
    activeLabels.push(`qty \u2264 ${max}`);
  }

  if (lowStockOnly === "true") {
    activeLabels.push("low stock only");
  }

  if (from || to) {
    const dateFilter = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to) dateFilter.$lte = new Date(`${to}T23:59:59.999`);
    itemFilter.updatedAt = dateFilter;
    dispatchFilter.dispatchDate = dateFilter;
    activeLabels.push(
      `date ${from || "\u2026"} to ${to || "\u2026"}`
    );
  }

  if (partyName.trim()) {
    dispatchFilter.partyName = new RegExp(escapeRegex(partyName.trim()), "i");
    activeLabels.push(`party "${partyName.trim()}"`);
  }
  if (billNumber.trim()) {
    dispatchFilter.billNumber = new RegExp(escapeRegex(billNumber.trim()), "i");
    activeLabels.push(`bill "${billNumber.trim()}"`);
  }

  return {
    itemFilter,
    dispatchFilter,
    lowStockOnly: lowStockOnly === "true",
    isFiltered: activeLabels.length > 0,
    filterSummary: activeLabels.length > 0 ? activeLabels.join(", ") : "None (showing all data)",
  };
}
