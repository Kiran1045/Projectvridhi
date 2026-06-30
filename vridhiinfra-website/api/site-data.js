import { Redis } from '@upstash/redis';

const DATA_KEY = 'vridhi:site-data';

const DEFAULT_SETTINGS = {
  phone: '+91 98765 43210',
  email: 'info@vridhiinfra.com',
  address: '123 Construction Avenue, Hyderabad, Telangana 500001',
  hours: 'Mon – Sat: 9:00 AM – 6:00 PM',
  statProjects: '10+',
  statYears: '3+',
  statClients: '30+',
  heroTagline: 'Building Dreams, Creating Landmarks',
  heroDescription:
    'Vridhi Infra specializes in building luxury homes and duplex homes with premium materials and modern design. We also provide JCB, water supply, and tractor services for your project needs.',
  logoImage: '',
  logoNamePrimary: 'Vridhi',
  logoNameAccent: 'Infra',
  logoLetter: 'V',
};

function getRedis() {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return Redis.fromEnv();
  }
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    return new Redis({
      url: process.env.KV_REST_API_URL,
      token: process.env.KV_REST_API_TOKEN,
    });
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const redis = getRedis();

  if (req.method === 'GET') {
    if (redis) {
      try {
        const stored = await redis.get(DATA_KEY);
        if (stored && typeof stored === 'object') {
          return res.status(200).json({
            settings: { ...DEFAULT_SETTINGS, ...stored.settings },
            projects: Array.isArray(stored.projects) ? stored.projects : [],
            source: 'cloud',
          });
        }
      } catch {
        /* fall through */
      }
    }

    return res.status(200).json({
      settings: DEFAULT_SETTINGS,
      projects: [],
      source: 'defaults',
    });
  }

  if (req.method === 'POST') {
    const adminPassword = process.env.ADMIN_PASSWORD || 'vridhi2026';
    const { password, settings, projects } = req.body || {};

    if (!password || password !== adminPassword) {
      return res.status(401).json({ error: 'Invalid admin password' });
    }

    if (!settings || !Array.isArray(projects)) {
      return res.status(400).json({ error: 'Invalid data' });
    }

    if (!redis) {
      return res.status(503).json({
        error:
          'Cloud storage not connected. In Vercel: Storage → Create Database → Upstash Redis → Connect to this project.',
      });
    }

    try {
      const payload = {
        settings: { ...DEFAULT_SETTINGS, ...settings },
        projects,
        updatedAt: Date.now(),
      };
      await redis.set(DATA_KEY, payload);
      return res.status(200).json({ ok: true, source: 'cloud' });
    } catch {
      return res.status(503).json({ error: 'Could not save to cloud storage. Try again.' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
