// src/routes/dashboard.routes.ts
import express from 'express';
import {
  getClientAdmin,
  updateMasterAdmin,
} from '../controllers//master.dashboard.controller';
import { masterAuthMiddleware } from '../middlewares/master.auth.middleware';

const router = express.Router();

router.get('/master-user', masterAuthMiddleware, getClientAdmin);

router.put('/master-user', masterAuthMiddleware, updateMasterAdmin);

export default router;
