import { Router } from 'express';
import { runAgent } from '../agent/agent';

const router = Router();

router.post('/agent', async (req, res, next) => {
  try {
    const { message } = req.body;
    const response = await runAgent(message);
    const safe = JSON.parse(
      JSON.stringify(response, (_, value) => (typeof value === 'bigint' ? value.toString() : value)),
    );
    res.json(safe);
  } catch (error) {
    next(error);
  }
});

export default router;
