import { Router, RequestHandler } from 'express';
import axios from 'axios';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate as RequestHandler);

router.post('/ask', async (req, res) => {
  try {
    const { question } = req.body;

    const businessId = req.user?.businessId;
    if (!businessId) {
      return res.status(400).json({ error: 'Business ID not found in token' });
    }

    const mastraUrl = process.env.MASTRA_API_URL || 'http://localhost:4111';
    const response = await axios.post(
      `${mastraUrl}/api/agents/inventory-analyst/generate`,
      {
        messages: [{ role: 'user', content: question }],
        teamId: businessId,
      },
      { timeout: 30000 }
    );

    res.json({ answer: response.data.text || response.data });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
});

export default router;
