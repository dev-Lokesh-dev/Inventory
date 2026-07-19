import ExcelJS from "exceljs";
import Category from "../models/Category.js";
import InventoryItem from "../models/InventoryItem.js";
import DispatchRecord from "../models/DispatchRecord.js";
import UserSettings from "../models/UserSettings.js";
import { buildInventoryReportPdf } from "../utils/pdfReport.js";
import { toCsv } from "../utils/csv.js";
import { parseReportFilters } from "../utils/reportFilters.js";

async function loadReportData(userId, query = {}) {
  const settings = await UserSettings.findOne({ user: userId });
  const lowStockThreshold = settings?.lowStockThreshold ?? 10;

  const { itemFilter, dispatchFilter, lowStockOnly, isFiltered, filterSummary } =
    await parseReportFilters(query, userId, InventoryItem);

  if (lowStockOnly) {
    const existingLte = itemFilter.quantity?.$lte;
    itemFilter.quantity = {
      ...itemFilter.quantity,
      $lte: existingLte !== undefined ? Math.min(existingLte, lowStockThreshold) : lowStockThreshold,
    };
  }

  const [items, dispatches, categoryCount] = await Promise.all([
    InventoryItem.find(itemFilter).populate("category", "name").sort({ name: 1 }),
    DispatchRecord.find(dispatchFilter).sort({ dispatchDate: -1 }),
    Category.countDocuments({ user: userId }),
  ]);

  const totalStock = items.reduce((sum, i) => sum + i.quantity, 0);
  const lowStockCount = items.filter((i) => i.quantity <= lowStockThreshold).length;

  return {
    companyName: settings?.companyName || "My Company",
    items,
    dispatches,
    categoryCount,
    totalStock,
    lowStockCount,
    lowStockThreshold,
    isFiltered,
    filterSummary,
  };
}

export async function generatePdfReport(req, res, next) {
  try {
    const {
      companyName,
      items,
      dispatches,
      categoryCount,
      totalStock,
      lowStockCount,
      lowStockThreshold,
      filterSummary,
    } = await loadReportData(req.userId, req.query);

    const summary = [
      `Total Items in Report: ${items.length}`,
      `Total Categories (account): ${categoryCount}`,
      `Remaining Stock (in report): ${totalStock}`,
      `Low Stock Items (<= ${lowStockThreshold}): ${lowStockCount}`,
      `Total Dispatches in Report: ${dispatches.length}`,
      `Filters Applied: ${filterSummary}`,
    ];

    const inventoryRows = items.map((item) => ({
      name: item.name,
      category: item.category?.name || "-",
      quantity: item.quantity,
      unit: item.unit,
      serials: item.serialNumbers.length
        ? item.serialNumbers.join(", ")
        : "-",
      updatedAt: new Date(item.updatedAt).toLocaleDateString(),
    }));

    const dispatchRows = dispatches.map((dispatch) => ({
      itemName: dispatch.itemNameSnapshot,
      quantity: dispatch.quantity,
      partyName: dispatch.partyName,
      billNumber: dispatch.billNumber,
      dispatchDate: new Date(dispatch.dispatchDate).toLocaleDateString(),
      checkedBy: dispatch.checkedBy || "-",
      stockRemainingAfter: dispatch.stockRemainingAfter,
    }));

    const pdfBytes = await buildInventoryReportPdf({
      companyName,
      summary,
      inventoryRows,
      dispatchRows,
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="inventory-report-${new Date()
        .toISOString()
        .slice(0, 10)}.pdf"`
    );

    return res.send(Buffer.from(pdfBytes));
  } catch (err) {
    next(err);
  }
}

export async function exportCsv(req, res, next) {
  try {
    const type = req.query.type === "dispatch" ? "dispatch" : "inventory";
    const { items, dispatches } = await loadReportData(req.userId, req.query);

    let csv;
    let filename;

    if (type === "dispatch") {
      csv = toCsv(
        [
          { key: "itemName", label: "Item" },
          { key: "quantity", label: "Quantity" },
          { key: "partyName", label: "Party Name" },
          { key: "billNumber", label: "Bill Number" },
          { key: "dispatchDate", label: "Dispatch Date" },
          { key: "checkedBy", label: "Checked By" },
          { key: "notes", label: "Notes" },
          { key: "stockRemainingAfter", label: "Stock Remaining After" },
        ],
        dispatches.map((d) => ({
          itemName: d.itemNameSnapshot,
          quantity: d.quantity,
          partyName: d.partyName,
          billNumber: d.billNumber,
          dispatchDate: new Date(d.dispatchDate).toISOString().slice(0, 10),
          checkedBy: d.checkedBy,
          notes: d.notes,
          stockRemainingAfter: d.stockRemainingAfter,
        }))
      );
      filename = "dispatch-history.csv";
    } else {
      csv = toCsv(
        [
          { key: "name", label: "Item Name" },
          { key: "category", label: "Category" },
          { key: "quantity", label: "Quantity" },
          { key: "unit", label: "Unit" },
          { key: "serialNumbers", label: "Serial Numbers" },
          { key: "createdAt", label: "Created Date" },
          { key: "updatedAt", label: "Updated Date" },
        ],
        items.map((i) => ({
          name: i.name,
          category: i.category?.name || "",
          quantity: i.quantity,
          unit: i.unit,
          serialNumbers: i.serialNumbers.join("; "),
          createdAt: new Date(i.createdAt).toISOString().slice(0, 10),
          updatedAt: new Date(i.updatedAt).toISOString().slice(0, 10),
        }))
      );
      filename = "inventory.csv";
    }

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send(csv);
  } catch (err) {
    next(err);
  }
}

export async function exportExcel(req, res, next) {
  try {
    const { items, dispatches } = await loadReportData(req.userId, req.query);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Inventory Management System";
    workbook.created = new Date();

    const inventorySheet = workbook.addWorksheet("Inventory");
    inventorySheet.columns = [
      { header: "Item Name", key: "name", width: 28 },
      { header: "Category", key: "category", width: 20 },
      { header: "Quantity", key: "quantity", width: 12 },
      { header: "Unit", key: "unit", width: 10 },
      { header: "Serial Numbers", key: "serialNumbers", width: 36 },
      { header: "Created Date", key: "createdAt", width: 16 },
      { header: "Updated Date", key: "updatedAt", width: 16 },
    ];
    inventorySheet.getRow(1).font = { bold: true };
    items.forEach((i) => {
      inventorySheet.addRow({
        name: i.name,
        category: i.category?.name || "",
        quantity: i.quantity,
        unit: i.unit,
        serialNumbers: i.serialNumbers.join(", "),
        createdAt: new Date(i.createdAt).toLocaleDateString(),
        updatedAt: new Date(i.updatedAt).toLocaleDateString(),
      });
    });

    const dispatchSheet = workbook.addWorksheet("Dispatch");
    dispatchSheet.columns = [
      { header: "Item", key: "itemName", width: 26 },
      { header: "Quantity", key: "quantity", width: 12 },
      { header: "Party Name", key: "partyName", width: 22 },
      { header: "Bill Number", key: "billNumber", width: 18 },
      { header: "Dispatch Date", key: "dispatchDate", width: 16 },
      { header: "Checked By", key: "checkedBy", width: 18 },
      { header: "Notes", key: "notes", width: 30 },
      { header: "Stock Remaining After", key: "stockRemainingAfter", width: 20 },
    ];
    dispatchSheet.getRow(1).font = { bold: true };
    dispatches.forEach((d) => {
      dispatchSheet.addRow({
        itemName: d.itemNameSnapshot,
        quantity: d.quantity,
        partyName: d.partyName,
        billNumber: d.billNumber,
        dispatchDate: new Date(d.dispatchDate).toLocaleDateString(),
        checkedBy: d.checkedBy,
        notes: d.notes,
        stockRemainingAfter: d.stockRemainingAfter,
      });
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="inventory-report-${new Date().toISOString().slice(0, 10)}.xlsx"`
    );

    await workbook.xlsx.write(res);
    return res.end();
  } catch (err) {
    next(err);
  }
}
