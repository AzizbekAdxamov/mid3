import { Request, Response, NextFunction } from 'express';

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  console.error('Express error:', err);
  res.status(500).json({ message: 'Server xatosi', error: err?.message ?? 'Nomaʼlum xato' });
}

export default errorHandler;
