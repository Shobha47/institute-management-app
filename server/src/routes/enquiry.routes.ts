// routes/enquiryRoutes.ts
import { Router } from "express";
import {
  addEnquiryController,
  deleteEnquiryController,
  editEnquiryController,
  getEnquiryByIdController,
  getEnquiryController,
  holdEnquiryController,
  lostdEnquiryController,
} from "../controllers/enquiry.controller";

const router = Router();

router.post("/enquiry", addEnquiryController);
router.put("/edit-enquiry", editEnquiryController);
router.get("/enquiry", getEnquiryController);
router.post("/enquiry/lost", lostdEnquiryController);
router.post("/enquiry/hold", holdEnquiryController);
router.delete("/enquiry/:id", deleteEnquiryController);
router.get("/enquiry/:id", getEnquiryByIdController);

export default router;
