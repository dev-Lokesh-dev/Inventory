import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { generatePdfReport, exportCsv, exportExcel } from "../controllers/reportsController.js";

const router = Router();

router.use(requireAuth);

router.get("/pdf", generatePdfReport);
router.get("/csv", exportCsv);
router.get("/excel", exportExcel);

export default router;
