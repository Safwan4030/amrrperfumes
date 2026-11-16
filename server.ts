import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

import createOrderHandler from './api/create-order.ts';
import verifyPaymentHandler from './api/verify-payment.ts';
import sendOrderEmailHandler from './api/send-order-email.ts';
import sendOtpEmailHandler from './api/send-otp-email.ts';
import delhiveryStatusHandler from './api/delhivery/status.ts';
import delhiveryTestConnectionHandler from './api/delhivery/test-connection.ts';
import delhiveryCheckPincodeHandler from './api/delhivery/check-pincode.ts';
import delhiveryCalculateShippingHandler from './api/delhivery/calculate-shipping.ts';
import delhiveryCreateShipmentHandler from './api/delhivery/create-shipment.ts';
import delhiveryTrackShipmentHandler from './api/delhivery/track-shipment.ts';

dotenv.config();

type HandlerFn = (req: any, res: any) => Promise<any> | any;

function adaptHandler(handler: HandlerFn) {
  return async (req: Request, res: Response) => {
    try {
      await handler(req, res);
    } catch (err: any) {
      console.error(`Unhandled API error at ${req.path}:`, err);
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          error: err?.message || 'Internal server error'
        });
      }
    }
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Backend Health Endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      service: 'amrr-backend',
      environment: isProd ? 'production' : 'development',
      timestamp: new Date().toISOString()
    });
  });

  // Payment & Order API Routes
  app.all('/api/create-order', adaptHandler(createOrderHandler));
  app.all('/api/verify-payment', adaptHandler(verifyPaymentHandler));

  // Transactional Email API Routes
  app.all('/api/send-order-email', adaptHandler(sendOrderEmailHandler));
  app.all('/api/send-otp-email', adaptHandler(sendOtpEmailHandler));

  // Delhivery Logistics API Routes
  app.all('/api/delhivery/status', adaptHandler(delhiveryStatusHandler));
  app.all('/api/delhivery/test-connection', adaptHandler(delhiveryTestConnectionHandler));
  app.all('/api/delhivery/check-pincode', adaptHandler(delhiveryCheckPincodeHandler));
  app.all('/api/delhivery/calculate-shipping', adaptHandler(delhiveryCalculateShippingHandler));
  app.all('/api/delhivery/create-shipment', adaptHandler(delhiveryCreateShipmentHandler));
  app.all('/api/delhivery/track-shipment', adaptHandler(delhiveryTrackShipmentHandler));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AMRR full-stack backend server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
