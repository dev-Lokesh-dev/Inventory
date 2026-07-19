import mongoose from "mongoose";

const dispatchRecordSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryItem",
      required: true,
      index: true,
    },
    // Denormalized snapshot so history survives even if the item is later
    // renamed or deleted. History must be permanent per spec.
    itemNameSnapshot: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    partyName: {
      type: String,
      required: true,
      trim: true,
    },
    billNumber: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    dispatchDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    checkedBy: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    stockRemainingAfter: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { timestamps: true }
);

dispatchRecordSchema.index({ user: 1, dispatchDate: -1 });
dispatchRecordSchema.index({ user: 1, partyName: 1 });

const DispatchRecord = mongoose.model("DispatchRecord", dispatchRecordSchema);
export default DispatchRecord;
