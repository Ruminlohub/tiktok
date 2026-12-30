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

// Search users endpoint used by index.html (USER_API_URL)
app.get('/api/users', (req, res) => {
  const q = String(req.query.q || '').replace(/^@+/, '').trim().toLowerCase();

  if (!q) {
    return res.json([]);
  }

  const results = USERS.filter(
    (u) =>
      u.handle.toLowerCase().includes(q) ||
      u.name.toLowerCase().includes(q)
  );

  return res.json(results);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
