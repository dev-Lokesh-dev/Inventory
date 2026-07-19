import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const PAGE_WIDTH = 842; // A4 landscape (points)
const PAGE_HEIGHT = 595;
const MARGIN = 40;
const ROW_HEIGHT = 18;
const HEADER_BLOCK_HEIGHT = 100;
const FOOTER_BLOCK_HEIGHT = 30;
const CONTENT_TOP = PAGE_HEIGHT - MARGIN - HEADER_BLOCK_HEIGHT + 20;
const CONTENT_BOTTOM = MARGIN + FOOTER_BLOCK_HEIGHT;

// Brand palette (matches the app's UI - see tailwind.config.js brand.* tokens)
const DARK = rgb(0.039, 0.078, 0.094); // base-950
const CORAL = rgb(1.0, 0.392, 0.322); // brand.indigo
const AMBER = rgb(1.0, 0.698, 0.22); // brand.violet
const TEAL = rgb(0.09, 0.78, 0.706); // brand.blue
const INK = rgb(0.13, 0.15, 0.18);
const MUTED = rgb(0.45, 0.47, 0.52);
const WHITE = rgb(1, 1, 1);
const HEADER_SUBTITLE = rgb(0.85, 0.85, 0.9);

const SECTION_THEME = {
  Inventory: {
    accent: TEAL,
    tint: rgb(0.91, 0.97, 0.96),
  },
  "Dispatch History": {
    accent: CORAL,
    tint: rgb(1, 0.94, 0.92),
  },
};

const INVENTORY_COLUMNS = [
  { key: "name", label: "Item Name", width: 190 },
  { key: "category", label: "Category", width: 130 },
  { key: "quantity", label: "Qty", width: 60 },
  { key: "unit", label: "Unit", width: 60 },
  { key: "serials", label: "Serial Numbers", width: 210 },
  { key: "updatedAt", label: "Updated", width: 112 },
];

const DISPATCH_COLUMNS = [
  { key: "itemName", label: "Item", width: 150 },
  { key: "quantity", label: "Qty", width: 50 },
  { key: "partyName", label: "Party", width: 140 },
  { key: "billNumber", label: "Bill #", width: 110 },
  { key: "dispatchDate", label: "Date", width: 85 },
  { key: "checkedBy", label: "Checked By", width: 110 },
  { key: "stockRemainingAfter", label: "Stock After", width: 117 },
];

function planTablePages({ sectionTitle, rows, extraFirstPageHeight = 0 }) {
  const plans = [];
  let remaining = rows.slice();
  let first = true;

  do {
    const reserved = first ? extraFirstPageHeight : 0;
    const tableTop = CONTENT_TOP - reserved;
    const availableForRows = tableTop - ROW_HEIGHT - CONTENT_BOTTOM;
    const capacity = Math.max(1, Math.floor(availableForRows / ROW_HEIGHT));
    const chunk = remaining.splice(0, capacity);

    plans.push({ sectionTitle, isFirst: first, rows: chunk, reserved });
    first = false;
  } while (remaining.length > 0);

  return plans;
}

function truncateToWidth(text, font, size, maxWidth) {
  if (font.widthOfTextAtSize(text, size) <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && font.widthOfTextAtSize(result + "…", size) > maxWidth) {
    result = result.slice(0, -1);
  }
  return result + "…";
}

export async function buildInventoryReportPdf({ companyName, summary, inventoryRows, dispatchRows }) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const generatedAt = new Date();

  const summaryBoxHeight = summary.length * 14 + 34;
  const summaryBlockHeight = summaryBoxHeight + 34; // box + "Inventory" title below it

  const inventoryPlans = planTablePages({
    sectionTitle: "Inventory",
    rows: inventoryRows,
    extraFirstPageHeight: summaryBlockHeight,
  });
  const dispatchPlans = planTablePages({
    sectionTitle: "Dispatch History",
    rows: dispatchRows,
    extraFirstPageHeight: 22,
  });

  const allPlans = [...inventoryPlans, ...dispatchPlans];
  const totalPages = allPlans.length;

  const drawHeader = (page, title, accent) => {
    // Top accent stripe - the one spot of brand color that's consistent
    // across every page regardless of section.
    page.drawRectangle({ x: 0, y: PAGE_HEIGHT - 4, width: PAGE_WIDTH, height: 4, color: accent });
    page.drawRectangle({ x: 0, y: PAGE_HEIGHT - 74, width: PAGE_WIDTH, height: 70, color: DARK });

    page.drawText(companyName || "Inventory Report", {
      x: MARGIN,
      y: PAGE_HEIGHT - 36,
      size: 19,
      font: boldFont,
      color: WHITE,
    });
    page.drawText(title, {
      x: MARGIN,
      y: PAGE_HEIGHT - 56,
      size: 10,
      font,
      color: HEADER_SUBTITLE,
    });
    const dateLabel = `Generated ${generatedAt.toLocaleDateString()} ${generatedAt.toLocaleTimeString()}`;
    const dateWidth = font.widthOfTextAtSize(dateLabel, 9);
    page.drawText(dateLabel, {
      x: PAGE_WIDTH - MARGIN - dateWidth,
      y: PAGE_HEIGHT - 36,
      size: 9,
      font,
      color: HEADER_SUBTITLE,
    });
  };

  const drawFooter = (page, num, accent) => {
    page.drawRectangle({
      x: MARGIN,
      y: FOOTER_BLOCK_HEIGHT,
      width: PAGE_WIDTH - 2 * MARGIN,
      height: 1.5,
      color: accent,
      opacity: 0.5,
    });
    const label = `Page ${num} of ${totalPages}`;
    const labelWidth = font.widthOfTextAtSize(label, 8);
    page.drawText(label, {
      x: PAGE_WIDTH - MARGIN - labelWidth,
      y: FOOTER_BLOCK_HEIGHT - 16,
      size: 8,
      font,
      color: MUTED,
    });
    page.drawText("Inventory Management System", {
      x: MARGIN,
      y: FOOTER_BLOCK_HEIGHT - 16,
      size: 8,
      font,
      color: MUTED,
    });
  };

  const drawTableHeader = (page, columns, y, theme) => {
    let x = MARGIN;
    page.drawRectangle({
      x: MARGIN,
      y: y - 4,
      width: PAGE_WIDTH - 2 * MARGIN,
      height: ROW_HEIGHT,
      color: theme.tint,
    });
    page.drawRectangle({
      x: MARGIN,
      y: y - 4,
      width: PAGE_WIDTH - 2 * MARGIN,
      height: 1.5,
      color: theme.accent,
    });
    for (const col of columns) {
      page.drawText(col.label, { x: x + 4, y, size: 9, font: boldFont, color: DARK });
      x += col.width;
    }
    return y - ROW_HEIGHT;
  };

  const drawRow = (page, columns, rowData, y, zebra) => {
    if (zebra) {
      page.drawRectangle({
        x: MARGIN,
        y: y - 4,
        width: PAGE_WIDTH - 2 * MARGIN,
        height: ROW_HEIGHT,
        color: rgb(0.97, 0.97, 0.98),
      });
    }
    let x = MARGIN;
    for (const col of columns) {
      const raw = rowData[col.key] ?? "";
      const text = truncateToWidth(String(raw), font, 8.5, col.width - 8);
      page.drawText(text, { x: x + 4, y, size: 8.5, font, color: INK });
      x += col.width;
    }
    return y - ROW_HEIGHT;
  };

  const drawSummaryBox = (page, y) => {
    const boxWidth = PAGE_WIDTH - 2 * MARGIN;
    const boxTop = y;
    const boxHeight = summaryBoxHeight;

    page.drawRectangle({
      x: MARGIN,
      y: boxTop - boxHeight + 14,
      width: boxWidth,
      height: boxHeight,
      color: rgb(0.97, 0.97, 0.98),
    });
    page.drawRectangle({
      x: MARGIN,
      y: boxTop - boxHeight + 14,
      width: 3,
      height: boxHeight,
      color: TEAL,
    });

    let cursorY = y - 8;
    page.drawText("Summary", { x: MARGIN + 16, y: cursorY, size: 12, font: boldFont, color: DARK });
    cursorY -= 18;
    for (const line of summary) {
      page.drawText(line, { x: MARGIN + 16, y: cursorY, size: 9.5, font, color: rgb(0.3, 0.32, 0.36) });
      cursorY -= 14;
    }
    return boxTop - boxHeight - 12;
  };

  allPlans.forEach((plan, index) => {
    const theme = SECTION_THEME[plan.sectionTitle];
    const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    drawHeader(
      page,
      plan.sectionTitle === "Inventory" ? "Inventory & Dispatch Report" : "Dispatch History",
      theme.accent
    );

    let y = CONTENT_TOP;

    if (plan.sectionTitle === "Inventory" && plan.isFirst) {
      y = drawSummaryBox(page, y);
      page.drawText("Inventory", { x: MARGIN, y, size: 13, font: boldFont, color: theme.accent });
      y -= 20;
    } else if (plan.sectionTitle === "Dispatch History" && plan.isFirst) {
      page.drawText("Dispatch History", { x: MARGIN, y, size: 13, font: boldFont, color: theme.accent });
      y -= 20;
    }

    const columns = plan.sectionTitle === "Inventory" ? INVENTORY_COLUMNS : DISPATCH_COLUMNS;
    y = drawTableHeader(page, columns, y, theme);

    if (plan.rows.length === 0) {
      const emptyLabel =
        plan.sectionTitle === "Inventory" ? "No inventory items yet." : "No dispatches recorded yet.";
      page.drawText(emptyLabel, { x: MARGIN, y, size: 9, font, color: MUTED });
    } else {
      plan.rows.forEach((row, i) => {
        y = drawRow(page, columns, row, y, i % 2 === 1);
      });
    }

    drawFooter(page, index + 1, theme.accent);
  });

  return pdfDoc.save();
}
