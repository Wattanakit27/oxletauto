// pages/api/data.js
// GET /api/data?seller=นั่ม → ข้อมูลเฉพาะนั่ม
// GET /api/data              → ข้อมูลทั้งหมด (admin)

const N8N_URL = 'https://n8n.srv1102218.hstgr.cloud/webhook/tld-data-api';

// cache ใน memory 5 นาที
let _cache = { data: null, ts: 0 };

async function fetchData() {
  if (_cache.data && Date.now() - _cache.ts < 5 * 60 * 1000) {
    return _cache.data;
  }
  const res = await fetch(N8N_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error('n8n error: ' + res.status);
  _cache = { data: await res.json(), ts: Date.now() };
  return _cache.data;
}

function filterBySeller(data, seller) {
  if (!seller || seller === 'admin') return data;
  return {
    ...data,
    sellers:      (data.sellers      || []).filter(s => s.name === seller),
    followCases:  (data.followCases  || []).filter(c => c.seller === seller),
    bookingCases: (data.bookingCases || []).filter(b => b.seller === seller),
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });

  const seller = req.query.seller || '';

  try {
    const full     = await fetchData();
    const filtered = filterBySeller(full, seller);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ ok: true, seller: seller || 'admin', ...filtered });
  } catch (err) {
    return res.status(502).json({ error: err.message });
  }
}
