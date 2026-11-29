import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { Community } from './community';
import { Api } from './api';

@Module({ controllers: [Api], providers: [Community] })
class AppModule {}

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
export async function createApp() {
  const cloud = process.env.VERCEL === '1' && process.env.VERCEL_ENV !== 'development';
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    abortOnError: !cloud,
    logger: process.env.NODE_ENV === 'test' ? false : ['error', 'warn', 'log'],
  });
  app.setGlobalPrefix('api');
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('origin');
    if (cloud) {
      const host = req.get('host');
      if (!host || req.get('x-forwarded-proto') !== 'https' || (origin && origin !== `https://${host}`)) {
        res.status(403).json({ message: 'Yêu cầu phải đến từ cùng địa chỉ HTTPS.' });
        return;
      }
      next();
      return;
    }
    const peer = req.socket.remoteAddress || '';
    let local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer);
    try {
      local &&= localHosts.has(new URL('http://' + req.get('host')).hostname);
      if (origin) {
        const url = new URL(origin);
        const allowed = new Set([
          '4300',
          '4301',
          '5173',
          '4173',
          process.env.GS_FRONTEND_PORT || '',
          process.env.PORT || '4301',
        ]);
        local &&=
          ['http:', 'https:'].includes(url.protocol) && localHosts.has(url.hostname) && allowed.has(url.port);
      }
    } catch {
      local = false;
    }
    if (!local) {
      res.status(403).json({ message: 'Demo chỉ cho phép truy cập từ localhost.' });
      return;
    }
    next();
  });
  app.useBodyParser('json', { limit: '600kb' });
  return app;
}
if (require.main === module) {
  void createApp().then(async (app) => {
    await app.listen(Number(process.env.PORT || 4301), '127.0.0.1');
    console.log('GatherSignal API on ' + (await app.getUrl()) + '/api');
  });
}
