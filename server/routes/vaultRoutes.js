import { Router } from "express";
import {
  getVaultItems,
  createVaultItem,
  updateVaultItem,
  deleteVaultItem,
} from "../controllers/vaultController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);

router.route("/").get(getVaultItems).post(createVaultItem);
router.route("/:id").put(updateVaultItem).delete(deleteVaultItem);

export default router;
