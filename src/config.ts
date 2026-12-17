import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'eventradar-dev-secret-change-me',
  firebaseServiceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH ?? './firebase-service-account.json',
  dbPath: process.env.DB_PATH ?? './data/eventradar.db',
  uploadsDir: './uploads',
};

export const CATEGORIES = ['music', 'tech', 'sports', 'church', 'business', 'culture'] as const;
export type Category = (typeof CATEGORIES)[number];
