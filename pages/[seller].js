// pages/[seller].js
// URL: /นั่ม → เห็นข้อมูลนั่ม
// URL: /admin → เห็นทั้งหมด

import { useState, useEffect } from 'react';
import Head from 'next/head';
import styles from '../styles/Dashboard.module.css';

const TEAMS = {
  A: ['โอ๊ต', 'บอย', 'เฟิร์ส', 'เจเจ', 'นั่ม', 'กอลฟ'],
  B: ['นวล', 'มด', 'มัท', 'เก้า', 'อุ้ม', 'แซน'],
  C: ['ใบตอง'],
};

function getTeam(name) {
  for (const [team, members] of Object.entries(TEAMS)) {
    if (members.includes(name)) return team;
  }
  return '-';
}

const STATUS_SKIP = ['จบ', 'ส่งมอบ', 'คืนเคส', 'คืน', 'ยกเลิก', 'ไม่สนใจ'];
const STATUS_FOLLOW = ['ติดตาม', 'รอตอบ', 'รอลูกค้า', 'โทรไม่รับ', 'ผิดนัด'];

function calcPipeline(cases) {
  const called = cases.filter(c => c.proof === 'ส่งแล้ว' || ['ติดตาม','รอตอบ','ผิดนัด'].some(s => (c.adminStatus||'').includes(s))).length;
  const follow = cases.filter(c => STATUS_FOLLOW.some(s => (c.adminStatus||'').includes(s))).length;
  const total  = cases.length;
  return { called, notCalled: total - called, follow, total };
}

export default function SellerPage({ seller }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [tab,     setTab]     = useState('overview');

  const isAdmin = seller === 'admin';
  const team    = getTeam(seller);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/data?seller=${encodeURIComponent(seller)}`)
      .then(r => r.json())
      .then(d => { if (d.error) throw new Error(d.error); setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [seller]);

  const title = isAdmin ? 'Admin — ทั้งหมด' : `${seller} | ทีม ${team}`;

  return (
    <>
      <Head>
        <title>Oxlet — {title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 12, position: 'sticky', top: 0, zIndex: 10 }}>
        <img src="/image/be5ed0ab0a42c5a16bb363accb14c1d8.png" alt="Oxlet" style={{ height: 36, borderRadius: 6 }} />
        <div>
          <div style={{ fontWeight: 600, fontSize: 16 }}>Oxlet Dashboard</div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>{title}</div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          {['overview', 'follow', 'booking'].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding: '6px 14px', borderRadius: 20, border: 'none', cursor: 'pointer',
              background: tab === t ? '#1d4ed8' : '#f3f4f6',
              color: tab === t ? '#fff' : '#374151', fontSize: 13, fontWeight: 500
            }}>
              {{ overview: 'ภาพรวม', follow: 'ติดตาม', booking: 'จอง' }[t]}
            </button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '20px 16px' }}>
        {loading && <div style={{ textAlign: 'center', padding: 60, color: '#9ca3af' }}>กำลังโหลด...</div>}
        {error   && <div style={{ background: '#fee2e2', color: '#b91c1c', padding: 16, borderRadius: 8 }}>ดึงข้อมูลไม่ได้: {error}</div>}

        {data && tab === 'overview' && <Overview data={data} seller={seller} isAdmin={isAdmin} />}
        {data && tab === 'follow'   && <FollowList cases={data.followCases || []} seller={seller} isAdmin={isAdmin} />}
        {data && tab === 'booking'  && <BookingList cases={data.bookingCases || []} isAdmin={isAdmin} />}
      </div>
    </>
  );
}

// ── OVERVIEW ────────────────────────────────────────────────
function Overview({ data, seller, isAdmin }) {
  const follow   = data.followCases  || [];
  const booking  = data.bookingCases || [];
  const sellers  = data.sellers      || [];

  if (isAdmin) {
    return (
      <div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
          <StatCard label="Lead เดือนนี้"  value={follow.length}  color="#3b82f6" />
          <StatCard label="Pipeline"       value={booking.length} color="#f59e0b" />
          <StatCard label="จบแล้ว"         value={booking.filter(b => b.status === 'ปล่อย').length} color="#10b981" />
        </div>
        <div style={{ fontWeight: 600, marginBottom: 12 }}>สรุปแต่ละเซลล์</div>
        {sellers.map(s => <SellerRow key={s.name} seller={s} />)}
      </div>
    );
  }

  const pipeline = calcPipeline(follow);
  const done     = booking.filter(b => b.status === 'ปล่อย').length;
  const pct      = pipeline.total > 0 ? Math.round(pipeline.called / pipeline.total * 100) : 0;

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
        <StatCard label="โทรแล้ว"    value={pipeline.called}    color="#10b981" />
        <StatCard label="ยังไม่โทร"  value={pipeline.notCalled} color="#ef4444" />
        <StatCard label="ต้องตาม"    value={pipeline.follow}    color="#f59e0b" />
      </div>

      <div style={{ background: '#fff', borderRadius: 12, padding: 16, border: '1px solid #e5e7eb', marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
          <span style={{ color: '#6b7280' }}>อัตราโทร</span>
          <span style={{ fontWeight: 600 }}>{pct}%</span>
        </div>
        <div style={{ height: 8, background: '#f3f4f6', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: '#10b981', borderRadius: 4, transition: 'width .3s' }} />
        </div>
      </div>

      <div style={{ background: '#fff', borderRadius: 12, padding: 16, border: '1px solid #e5e7eb' }}>
        <div style={{ fontWeight: 600, marginBottom: 12 }}>Pipeline จอง ({booking.length} เคส)</div>
        {booking.length === 0 ? (
          <div style={{ color: '#9ca3af', textAlign: 'center', padding: 20 }}>ยังไม่มีเคสจอง</div>
        ) : (
          booking.slice(0, 5).map((b, i) => <BookingRow key={i} b={b} />)
        )}
        {booking.length > 5 && <div style={{ textAlign: 'center', color: '#9ca3af', fontSize: 13, marginTop: 8 }}>+ อีก {booking.length - 5} เคส</div>}
      </div>
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div style={{ background: '#fff', borderRadius: 12, padding: 16, border: '1px solid #e5e7eb', textAlign: 'center' }}>
      <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{label}</div>
    </div>
  );
}

function SellerRow({ seller }) {
  return (
    <div style={{ background: '#fff', borderRadius: 10, padding: '12px 16px', border: '1px solid #e5e7eb', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#1d4ed8', fontSize: 14 }}>
        {seller.name?.[0] || '?'}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600 }}>{seller.name}</div>
        <div style={{ fontSize: 12, color: '#9ca3af' }}>Lead: {seller.leadCount || 0} | จบ: {seller.closedCount || 0}/{seller.target || 0}</div>
      </div>
      <a href={`/${seller.name}`} style={{ fontSize: 12, color: '#3b82f6', textDecoration: 'none' }}>ดูรายละเอียด →</a>
    </div>
  );
}

// ── FOLLOW LIST ─────────────────────────────────────────────
function FollowList({ cases, isAdmin }) {
  const [search, setSearch] = useState('');
  const filtered = cases.filter(c =>
    !search || (c.code||'').includes(search) || (c.phone||'').includes(search) || (c.note||'').includes(search)
  );

  return (
    <div>
      <input
        placeholder="ค้นหา code / เบอร์ / note"
        value={search} onChange={e => setSearch(e.target.value)}
        style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid #e5e7eb', marginBottom: 12, fontSize: 14 }}
      />
      <div style={{ color: '#6b7280', fontSize: 13, marginBottom: 8 }}>รวม {filtered.length} เคส</div>
      {filtered.length === 0 && <div style={{ textAlign: 'center', color: '#9ca3af', padding: 40 }}>ไม่พบเคส</div>}
      {filtered.map((c, i) => (
        <div key={i} style={{ background: '#fff', borderRadius: 10, padding: '12px 16px', border: '1px solid #e5e7eb', marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontWeight: 600, color: '#3b82f6' }}>{c.code}</span>
            {isAdmin && <span style={{ fontSize: 12, color: '#6b7280' }}>{c.seller}</span>}
            <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: '#fef3c7', color: '#92400e' }}>{c.adminStatus || 'ติดตาม'}</span>
          </div>
          <div style={{ fontSize: 13, color: '#374151' }}>{c.phone} {c.car ? '· ' + c.car : ''}</div>
          {c.note && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>{c.note}</div>}
        </div>
      ))}
    </div>
  );
}

// ── BOOKING LIST ─────────────────────────────────────────────
function BookingList({ cases, isAdmin }) {
  const STATUS_COLOR = { 'จอง':'#f59e0b','รอเซ็นต์':'#3b82f6','รอผล':'#f97316','รอปล่อย':'#8b5cf6','ปล่อย':'#10b981','รีเจ็ก':'#ef4444' };
  return (
    <div>
      <div style={{ color: '#6b7280', fontSize: 13, marginBottom: 12 }}>Pipeline {cases.length} เคส</div>
      {cases.length === 0 && <div style={{ textAlign: 'center', color: '#9ca3af', padding: 40 }}>ยังไม่มีเคส</div>}
      {cases.map((b, i) => <BookingRow key={i} b={b} showSeller={isAdmin} />)}
    </div>
  );
}

function BookingRow({ b, showSeller }) {
  const STATUS_COLOR = { 'จอง':'#f59e0b','รอเซ็นต์':'#3b82f6','รอผล':'#f97316','รอปล่อย':'#8b5cf6','ปล่อย':'#10b981','รีเจ็ก':'#ef4444' };
  return (
    <div style={{ background: '#fff', borderRadius: 10, padding: '12px 16px', border: '1px solid #e5e7eb', marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontWeight: 600 }}>{b.customer || '—'}</span>
        <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: STATUS_COLOR[b.status] + '22', color: STATUS_COLOR[b.status] || '#6b7280', fontWeight: 600 }}>
          {b.status}
        </span>
      </div>
      <div style={{ fontSize: 13, color: '#6b7280' }}>
        {b.car} {b.plate ? '· ' + b.plate : ''}
        {showSeller && b.seller ? ' · ' + b.seller : ''}
      </div>
      {b.signDate && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>นัดเซ็น: {b.signDate}</div>}
    </div>
  );
}

// ── getServerSideProps ───────────────────────────────────────
export async function getServerSideProps({ params }) {
  const seller = params.seller || 'admin';
  return { props: { seller } };
}
