import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { get, run } from '../db.js';
import { createToken } from '../lib/auth.js';
import { ApiError } from '../lib/errors.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must have at least 2 characters'),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(6, 'Password must have at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
});

type UserRow = { id: string; name: string; email: string; language: string; password_hash: string };

const publicUser = (u: UserRow) => ({ id: u.id, name: u.name, email: u.email, language: u.language });

// POST /v1/auth/register  { name, email, password }  ->  { token, user }
router.post('/register', async (req, res) => {
  const body = registerSchema.parse(req.body);
  if (get('SELECT 1 FROM users WHERE email = ?', body.email)) {
    throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
  }
  const id = randomUUID();
  const hash = await bcrypt.hash(body.password, 10);
  run(
    'INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
    id, body.name, body.email, hash, new Date().toISOString(),
  );
  const user = get<UserRow>('SELECT * FROM users WHERE id = ?', id)!;
  res.status(201).json({ token: await createToken(id), user: publicUser(user) });
});

// POST /v1/auth/login  { email, password }  ->  { token, user }
router.post('/login', async (req, res) => {
  const body = loginSchema.parse(req.body);
  const user = get<UserRow>('SELECT * FROM users WHERE email = ?', body.email);
  if (!user || !(await bcrypt.compare(body.password, user.password_hash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Wrong email or password');
  }
  res.json({ token: await createToken(user.id), user: publicUser(user) });
});

export default router;
