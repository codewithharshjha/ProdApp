import { Router } from "express";
import * as productController from "../controllers/productController.js";
import { shouldBeUser } from "../middleware/authmiddleware.js";
import * as uploadController from "../controllers/uploadController.js";

const router = Router();

// Public read
router.get("/", productController.listProducts);
router.get("/category/:category", productController.getProductByCategoryController);
router.get("/:id", productController.getProductByProductIdController);
router.get("/:search", productController.getProduct);

// Protected write
router.post("/uploads/presign", uploadController.presignProductImage);
router.post("/create", productController.createProductHandler);
router.patch("/:id", shouldBeUser, productController.updateProductHandler);
router.delete("/:id", shouldBeUser, productController.deleteProductHandler);
router.post("/bulk-delete", shouldBeUser, productController.bulkDeleteProducts);

export default router;
