// lib/security.js
import crypto from 'crypto';

// Retain the old env spelling for deployments that already configure it.
const SECRET = process.env.LIKES_SECRET_KEY || process.env.likes_SECRET_KEY || '';

export const generateSignature = (blogid, ip) => {
  if (!SECRET) throw new Error('LIKES_SECRET_KEY is not configured');
  return crypto
    .createHmac('sha256', SECRET)
    .update(`${blogid}-${ip}`)
    .digest('hex');
};

export const validateSignature = (signature, blogid, ip) => {
  if (typeof signature !== 'string' || signature.length !== 64) return false;
  const expectedSignature = generateSignature(blogid, ip);
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
};
