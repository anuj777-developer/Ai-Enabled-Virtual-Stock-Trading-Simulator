import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import Portfolio from '../models/Portfolio';
import Watchlist from '../models/Watchlist';
import { env } from '../config/env';

const signToken = (userId: string) => jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as any });

const setAuthCookie = (res: Response, token: string): void => {
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
};

export const signup = async (req: Request, res: Response): Promise<void> => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!name || !email || !password) {
    res.status(400).json({ success: false, message: 'All fields are required' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    return;
  }

  const exists = await User.findOne({ email });
  if (exists) {
    res.status(400).json({ success: false, message: 'Email already registered' });
    return;
  }

  const user = await User.create({ name, email, password });
  await Portfolio.create({ userId: user._id, holdings: [] });
  await Watchlist.create({ userId: user._id, stocks: [] });

  res.status(201).json({
    success: true,
    message: 'Account created successfully. Please sign in.',
    data: { user }
  });
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password) {
    res.status(400).json({ success: false, message: 'Email and password are required' });
    return;
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    res.status(401).json({ success: false, message: 'Invalid credentials' });
    return;
  }

  const token = signToken(user._id.toString());
  setAuthCookie(res, token);

  const userJson = user.toObject();
  delete (userJson as { password?: string }).password;

  res.json({ success: true, message: 'Login successful', data: { token, user: userJson } });
};

export const logout = async (_req: Request, res: Response): Promise<void> => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out successfully' });
};

export const me = async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Unauthorized' });
    return;
  }
  res.json({ success: true, data: req.user });
};
