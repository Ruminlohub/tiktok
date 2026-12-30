const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Allow requests from your frontend (index.html)
app.use(cors());
app.use(express.json());

// Sample real-format user directory.
// Later, replace or populate this from a database (like Supabase/Firebase)
// when users sign in with TikTok Login Kit.
const USERS = [
  {
    name: 'Luna Mae',
    handle: 'luna',
    followers: 2400000,
    verified: true,
    avatar: '',
    color: '#FE2C55'
  },
  {
    name: 'Lana Cruz',
    handle: 'lana.official',
    followers: 842000,
    verified: true,
    avatar: '',
    color: '#007DFE'
  },
  {
    name: 'Ian Reyes',
    handle: 'ian.plays',
    followers: 1100000,
    verified: true,
    avatar: '',
    color: '#7C3AED'
  }
];

// Health check route
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'TikTok Transfer API is running' });
});

// Attempt to fetch public TikTok profile data directly from the profile page
async function fetchTikTokProfile(username) {
  const cleanHandle = username.replace(/^@+/, '').trim();
  const url = `https://www.tiktok.com/@${encodeURIComponent(cleanHandle)}`;

  const response = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9'
    }
  });

  if (!response.ok) return null;

  const html = await response.text();
  const match = html.match(
    /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/
  );
  if (!match) return null;

  const json = JSON.parse(match[1]);
  const userInfo =
    json?.['__DEFAULT_SCOPE__']?.['webapp.user-detail']?.userInfo;

  if (!userInfo?.user) return null;

  return {
    name: userInfo.user.nickname || cleanHandle,
    handle: userInfo.user.uniqueId || cleanHandle,
    followers: Number(userInfo.stats?.followerCount || 0),
    verified: Boolean(userInfo.user.verified),
    avatar: userInfo.user.avatarLarger || userInfo.user.avatarMedium || '',
    color: '#161823'
  };
}

// Search users endpoint used by index.html (USER_API_URL)
app.get('/api/users', async (req, res) => {
  const q = String(req.query.q || '').replace(/^@+/, '').trim().toLowerCase();

  if (!q) {
    return res.json([]);
  }

  // 1. Try live TikTok public profile lookup
  try {
    const liveUser = await fetchTikTokProfile(q);
    if (liveUser) {
      return res.json([liveUser]);
    }
  } catch (err) {
    console.warn('Live TikTok lookup failed:', err.message);
  }

  // 2. Fallback to local directory
  const results = USERS.filter(
    (u) =>
      u.handle.toLowerCase().includes(q) ||
      u.name.toLowerCase().includes(q)
  );

  return res.json(results);
});

// Proxy avatar images so iPhone Safari & Android browsers bypass TikTok CDN blocks
app.get('/api/avatar', async (req, res) => {
  const imageUrl = String(req.query.url || '').trim();
  if (!imageUrl || !imageUrl.startsWith('http')) {
    return res.status(400).send('Invalid image URL');
  }

  try {
    const imgRes = await fetch(imageUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Referer': 'https://www.tiktok.com/'
      }
    });

    if (!imgRes.ok) {
      return res.status(imgRes.status).send('Failed to fetch avatar');
    }

    const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
    const buffer = Buffer.from(await imgRes.arrayBuffer());
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.send(buffer);
  } catch (err) {
    return res.status(502).send('Avatar proxy error');
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
