// routes/tenantRoutes.ts
import { Router } from 'express';
import { addBatchController, getBatchController } from '../controllers/batch.controller';

const router = Router();

router.post('/create-batch', addBatchController);

router.get('/batch', getBatchController);

export default router;
