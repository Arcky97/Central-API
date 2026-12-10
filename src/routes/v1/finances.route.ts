import { Router } from "express";
import { requireScope } from "../../middleware/requireScope";
import { asyncHandler } from "../../utils/asyncHandler";
import { FinanceController } from "../../controllers/finance.controller";
import { authenticateGoogleSession } from "../../middleware/google-session";

const router = Router();

router.use(requireScope("website", "admin"));
router.use(authenticateGoogleSession);

router.get("/", asyncHandler(FinanceController.getAllFinanceItems));
router.get("/:date", asyncHandler(FinanceController.getAllFinanceItems));

router.post("/", asyncHandler(FinanceController.createFinanceItem));

router.patch("/:itemId", asyncHandler(FinanceController.updateFinanceItem));

router.delete("/:itemId", asyncHandler(FinanceController.removeFinanceItem));

export default router;