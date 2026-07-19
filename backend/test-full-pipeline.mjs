import { parseReportFilters } from "./src/utils/reportFilters.js";
import { buildInventoryReportPdf } from "./src/utils/pdfReport.js";
import fs from "fs";

// Fake Mongoose-like model supporting the exact chains used in reportFilters.js
const fakeItems = [
  { _id: "i1", category: "catA", name: "Widget" },
  { _id: "i2", category: "catA", name: "Gadget" },
  { _id: "i3", category: "catB", name: "Gizmo" },
];

function makeFakeInventoryItemModel(items) {
  return {
    find(filter) {
      // Only implement what parseReportFilters actually needs: user + category $in
      let results = items;
      if (filter.category && filter.category.$in) {
        results = results.filter((i) => filter.category.$in.includes(i.category));
      }
      return {
        distinct(field) {
          return Promise.resolve(results.map((r) => r[field.replace("_", "")] ?? r._id));
        },
      };
    },
  };
}

const fakeModel = makeFakeInventoryItemModel(fakeItems);

// Test WITH category filter (exercises the .find().distinct() chain)
const withCategoryFilter = await parseReportFilters(
  { categories: "catA" },
  "user1",
  fakeModel
);
console.log("Category filter result:");
console.log(JSON.stringify(withCategoryFilter, null, 2));

if (!withCategoryFilter.dispatchFilter.item || !withCategoryFilter.dispatchFilter.item.$in) {
  throw new Error("FAIL: dispatchFilter.item.$in was not set correctly");
}
if (withCategoryFilter.dispatchFilter.item.$in.length !== 2) {
  throw new Error("FAIL: expected 2 matching item ids, got " + withCategoryFilter.dispatchFilter.item.$in.length);
}
console.log("PASS: category -> dispatch item id resolution works\n");

// Now build a PDF end to end with this filtered data to make sure nothing downstream breaks
const pdfBytes = await buildInventoryReportPdf({
  companyName: "Test Co",
  summary: [`Filters Applied: ${withCategoryFilter.filterSummary}`],
  inventoryRows: fakeItems.map((i) => ({
    name: i.name,
    category: i.category,
    quantity: 5,
    unit: "pcs",
    serials: "",
    updatedAt: "2026-07-16",
  })),
  dispatchRows: [],
});
fs.writeFileSync("/tmp/full-pipeline-test.pdf", pdfBytes);
console.log("PASS: full pipeline produced a PDF,", pdfBytes.length, "bytes");
