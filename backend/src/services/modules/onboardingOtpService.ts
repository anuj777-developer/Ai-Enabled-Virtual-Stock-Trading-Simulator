import nodemailer from 'nodemailer';
import twilio from 'twilio';
import { env } from '../../config/env';
import { cacheService } from '../cacheService';

const OTP_PREFIX = 'onboarding_otp:';

type Channel = 'mobile' | 'email';

type OtpPayload = {
  otp: string;
  mobile: string;
  email: string;
  createdAt: string;
};

const normalizeMobile = (input: string): string => {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.startsWith('+')) return digits;
  return `+${digits}`;
};

const createOtp = (): string => String(Math.floor(100000 + Math.random() * 900000));

const getKey = (userId: string, channel: Channel): string => `${OTP_PREFIX}${userId}:${channel}`;

const getEmailTransport = () => {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) return null;
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS
    }
  });
};

const sendSms = async (to: string, otp: string) => {
  if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_FROM_NUMBER) {
    throw new Error('SMS provider is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER.');
  }

  const client = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);
  await client.messages.create({
    from: env.TWILIO_FROM_NUMBER,
    to,
    body: `Your TradeSim OTP is ${otp}. It expires in ${Math.floor(env.OTP_TTL_SECONDS / 60)} minutes.`
  });
};

const sendEmail = async (to: string, otp: string) => {
  const transporter = getEmailTransport();
  if (!transporter) {
    throw new Error('Email provider is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM_EMAIL.');
  }

  await transporter.sendMail({
    from: env.SMTP_FROM_EMAIL,
    to,
    subject: 'TradeSim OTP Verification',
    text: `Your TradeSim OTP is ${otp}. It expires in ${Math.floor(env.OTP_TTL_SECONDS / 60)} minutes.`
  });
};

export class OnboardingOtpService {
  async sendOtps(userId: string, mobile: string, email: string) {
    const mobileOtp = createOtp();
    const emailOtp = createOtp();

    const normalizedMobile = normalizeMobile(mobile);
    const normalizedEmail = String(email || '').trim().toLowerCase();

    const mobilePayload: OtpPayload = {
      otp: mobileOtp,
      mobile: normalizedMobile,
      email: normalizedEmail,
      createdAt: new Date().toISOString()
    };

    const emailPayload: OtpPayload = {
      otp: emailOtp,
      mobile: normalizedMobile,
      email: normalizedEmail,
      createdAt: new Date().toISOString()
    };

    await Promise.all([
      cacheService.set(getKey(userId, 'mobile'), JSON.stringify(mobilePayload), env.OTP_TTL_SECONDS),
      cacheService.set(getKey(userId, 'email'), JSON.stringify(emailPayload), env.OTP_TTL_SECONDS)
    ]);

    await Promise.all([
      sendSms(normalizedMobile, mobileOtp),
      sendEmail(normalizedEmail, emailOtp)
    ]);

    return {
      mobile: normalizedMobile,
      email: normalizedEmail,
      expiresIn: env.OTP_TTL_SECONDS
    };
  }

  async verifyOtps(userId: string, input: { mobile: string; email: string; mobileOtp: string; emailOtp: string }) {
    const [mobileRaw, emailRaw] = await Promise.all([
      cacheService.get(getKey(userId, 'mobile')),
      cacheService.get(getKey(userId, 'email'))
    ]);

    if (!mobileRaw || !emailRaw) {
      return { ok: false, message: 'OTP expired. Please request new OTP.' };
    }

    const mobilePayload = JSON.parse(mobileRaw) as OtpPayload;
    const emailPayload = JSON.parse(emailRaw) as OtpPayload;

    const normalizedMobile = normalizeMobile(input.mobile);
    const normalizedEmail = String(input.email || '').trim().toLowerCase();

    const mobileOk =
      mobilePayload.mobile === normalizedMobile &&
      mobilePayload.email === normalizedEmail &&
      String(mobilePayload.otp) === String(input.mobileOtp || '').trim();

    const emailOk =
      emailPayload.mobile === normalizedMobile &&
      emailPayload.email === normalizedEmail &&
      String(emailPayload.otp) === String(input.emailOtp || '').trim();

    if (!mobileOk || !emailOk) {
      return { ok: false, message: 'Invalid OTP. Please try again.' };
    }

    await Promise.all([
      cacheService.del(getKey(userId, 'mobile')),
      cacheService.del(getKey(userId, 'email'))
    ]);

    return { ok: true, normalizedMobile, normalizedEmail };
  }

  async testProviders(input: { mobile?: string; email?: string; sendTest?: boolean }) {
    const sendTest = Boolean(input.sendTest);
    const mobile = input.mobile ? normalizeMobile(input.mobile) : '';
    const email = input.email ? String(input.email).trim().toLowerCase() : '';

    const twilioConfigured = Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER);
    const smtpConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

    const twilioResult: Record<string, unknown> = { configured: twilioConfigured, reachable: false };
    const smtpResult: Record<string, unknown> = { configured: smtpConfigured, reachable: false };

    if (twilioConfigured) {
      try {
        const client = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);
        await client.api.accounts(env.TWILIO_ACCOUNT_SID).fetch();
        twilioResult.reachable = true;
      } catch (error: any) {
        twilioResult.error = error?.message || 'Twilio validation failed';
      }
    } else {
      twilioResult.error = 'Twilio credentials are missing';
    }

    const transporter = getEmailTransport();
    if (smtpConfigured && transporter) {
      try {
        await transporter.verify();
        smtpResult.reachable = true;
      } catch (error: any) {
        smtpResult.error = error?.message || 'SMTP validation failed';
      }
    } else {
      smtpResult.error = 'SMTP credentials are missing';
    }

    const delivery: Record<string, unknown> = { attempted: sendTest, smsSent: false, emailSent: false };
    if (sendTest) {
      const testOtp = createOtp();
      if (mobile && twilioResult.reachable === true) {
        try {
          await sendSms(mobile, testOtp);
          delivery.smsSent = true;
        } catch (error: any) {
          delivery.smsError = error?.message || 'SMS send failed';
        }
      }

      if (email && smtpResult.reachable === true) {
        try {
          await sendEmail(email, testOtp);
          delivery.emailSent = true;
        } catch (error: any) {
          delivery.emailError = error?.message || 'Email send failed';
        }
      }
    }

    return {
      twilio: twilioResult,
      smtp: smtpResult,
      delivery
    };
  }
}

export const onboardingOtpService = new OnboardingOtpService();
