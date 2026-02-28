import { Request, Response } from 'express';
import User from '../models/User';
import { onboardingOtpService } from '../services/modules/onboardingOtpService';

const isValidEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isValidIndianMobile = (mobile: string): boolean => /^\d{10}$/.test(String(mobile || '').replace(/\D/g, '').slice(-10));

export const getOnboardingStatus = async (req: Request, res: Response): Promise<void> => {
  const userId = String(req.user?._id || '');
  const user = await User.findById(userId);
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found' });
    return;
  }

  res.json({
    success: true,
    data: {
      onboardingCompleted: Boolean(user.onboardingCompleted),
      emailVerified: Boolean(user.emailVerified),
      mobileVerified: Boolean(user.mobileVerified),
      mobileNumber: user.mobileNumber || ''
    }
  });
};

export const sendOnboardingOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = String(req.user?._id || '');
    const mobile = String(req.body.mobile || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();

    if (!isValidIndianMobile(mobile) || !isValidEmail(email)) {
      res.status(400).json({ success: false, message: 'Provide valid mobile number and email.' });
      return;
    }

    const result = await onboardingOtpService.sendOtps(userId, mobile, email);

    res.json({
      success: true,
      message: 'OTP sent successfully to mobile and email.',
      data: {
        mobile: result.mobile,
        email: result.email,
        expiresIn: result.expiresIn
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to send OTP.' });
  }
};

export const verifyOnboardingOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = String(req.user?._id || '');
    const mobile = String(req.body.mobile || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const mobileOtp = String(req.body.mobileOtp || '').trim();
    const emailOtp = String(req.body.emailOtp || '').trim();

    if (!mobile || !email || !mobileOtp || !emailOtp) {
      res.status(400).json({ success: false, message: 'All fields are required for OTP verification.' });
      return;
    }

    const verified = await onboardingOtpService.verifyOtps(userId, { mobile, email, mobileOtp, emailOtp });
    if (!verified.ok) {
      res.status(400).json({ success: false, message: verified.message });
      return;
    }
    const normalizedMobile = verified.normalizedMobile || '';
    const normalizedEmail = verified.normalizedEmail || '';

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    user.mobileNumber = normalizedMobile;
    user.email = normalizedEmail;
    user.mobileVerified = true;
    user.emailVerified = true;
    user.onboardingCompleted = true;
    user.onboardingCompletedAt = new Date();
    await user.save();

    res.json({
      success: true,
      message: 'OTP verified successfully.',
      data: {
        onboardingCompleted: true,
        mobileVerified: true,
        emailVerified: true,
        mobileNumber: user.mobileNumber
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to verify OTP.' });
  }
};

export const testOnboardingProviders = async (req: Request, res: Response): Promise<void> => {
  try {
    const mobile = String(req.body.mobile || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const sendTest = Boolean(req.body.sendTest);

    const data = await onboardingOtpService.testProviders({ mobile, email, sendTest });
    res.json({
      success: true,
      message: sendTest ? 'Provider test executed.' : 'Provider configuration validated.',
      data
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Provider test failed.' });
  }
};
