import blogs from '@/lib/blogs';
import interactions from '@/lib/interactions';
import { getClientIp } from '@/lib/get-ip';
import { generateSignature, validateSignature } from '@/lib/security';

const rateLimitMap = new Map();

const isRateLimited = (ip) => {
  const now = Date.now();
  const windowTime = 60 * 1000;
  const requestLimit = 20;
  const clientStats = rateLimitMap.get(ip) || { count: 0, lastRequest: now };

  if (now - clientStats.lastRequest > windowTime) {
    rateLimitMap.set(ip, { count: 1, lastRequest: now });
    return false;
  }
  if (clientStats.count >= requestLimit) return true;
  clientStats.count += 1;
  rateLimitMap.set(ip, clientStats);
  return false;
};

export default async function handler(req, res) {
  const { blogid } = req.query;
  const userIp = getClientIp(req);

  if (!blogid || Array.isArray(blogid)) {
    return res.status(400).json({ message: 'Missing or invalid blogid' });
  }
  if (isRateLimited(userIp)) {
    return res.status(429).json({ message: 'Too many requests. Please slow down.' });
  }

  try {
    if (!(await blogs.blogExists(blogid))) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    if (req.method === 'GET') {
      const state = await interactions.getLikeState(blogid, userIp);
      return res.status(200).json({
        ...state,
        token: generateSignature(blogid, userIp),
      });
    }

    if (req.method === 'POST') {
      const { token } = req.body || {};
      if (!token) return res.status(403).json({ message: 'Missing security token' });
      if (!validateSignature(token, blogid, userIp)) {
        return res.status(403).json({ message: 'Invalid session or IP mismatch' });
      }
      const result = await interactions.toggleLike(blogid, userIp);
      return res.status(200).json({
        message: `Successfully ${result.action}`,
        likes: result.likes,
        liked: result.liked,
      });
    }

    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (err) {
    console.error('Error handling likes:', err);
    return res.status(500).json({ message: 'Error updating likes' });
  }
}
