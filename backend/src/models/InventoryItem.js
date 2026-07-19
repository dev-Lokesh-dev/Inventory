import mongoose from "mongoose";
import { sortSerialNumbers } from "../utils/sortSerialNumbers.js";

const inventoryItemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
      default: "pcs",
    },
    serialNumbers: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

inventoryItemSchema.index({ user: 1, name: 1 });
inventoryItemSchema.index({ user: 1, category: 1 });
// Enables fast text search for the global/instant search feature.
inventoryItemSchema.index({ name: "text" });

inventoryItemSchema.pre("save", function (next) {
  if (this.isModified("serialNumbers")) {
    this.serialNumbers = sortSerialNumbers(this.serialNumbers);
  }
  next();
});

const InventoryItem = mongoose.model("InventoryItem", inventoryItemSchema);
export default InventoryItem;
