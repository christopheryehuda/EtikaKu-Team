import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import EtikaNavbar from '../../components/layout/EtikaNavbar';
import {
  BookOpen, Target, Star,
  CalendarDays, ChevronLeft, ChevronRight, Check, Clock3, Heart, Award,
  Sparkles, LoaderCircle, Trophy
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import './daily-challenges.css';

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const toDateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};
const todayKey = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
};
const formatLongDate = (dateKey) => new Date(`${dateKey}T12:00:00+07:00`).toLocaleDateString('id-ID', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta'
});

function DailyChallenges() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [userName, setUserName] = useState('Pengguna');
  const [totalPoints, setTotalPoints] = useState(0);
  const [challenges, setChallenges] = useState([]);
  const [completedRows, setCompletedRows] = useState([]);
  const [historyRows, setHistoryRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const today = todayKey();

  const loadPage = useCallback(async () => {
    setError('');
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData?.user) {
      navigate('/login', { replace: true });
      return;
    }

    const currentUser = authData.user;
    setUser(currentUser);
    const fullName = currentUser.user_metadata?.full_name
      || currentUser.user_metadata?.name
      || currentUser.email?.split('@')[0]
      || 'Pengguna';
    setUserName(fullName.split(' ')[0]);

    const [challengeResult, completionResult, historyResult, pointResult] = await Promise.all([
      supabase
        .from('daily_challenges')
        .select('id, title, description, category, points, display_order')
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('user_daily_challenges')
        .select('id, challenge_id, challenge_date, completed_at')
        .eq('user_id', currentUser.id)
        .eq('challenge_date', today),
      supabase
        .from('user_daily_challenges')
        .select('id, challenge_id, challenge_date, completed_at, daily_challenges(title, category, points)')
        .eq('user_id', currentUser.id)
        .order('challenge_date', { ascending: false })
        .order('completed_at', { ascending: false })
        .limit(60),
      supabase
        .from('user_point_transactions')
        .select('points')
        .eq('user_id', currentUser.id)
    ]);

    if (challengeResult.error) {
      console.error('Gagal memuat tantangan:', challengeResult.error);
      setError('Tantangan belum dapat dimuat. Pastikan SQL Tantangan Harian sudah dijalankan.');
    } else {
      setChallenges(challengeResult.data || []);
    }

    if (completionResult.error) {
      console.error('Gagal memuat progres hari ini:', completionResult.error);
    } else {
      setCompletedRows(completionResult.data || []);
    }

    if (historyResult.error) {
      console.error('Gagal memuat riwayat tantangan:', historyResult.error);
    } else {
      setHistoryRows(historyResult.data || []);
    }

    if (pointResult.error) {
      console.error('Gagal memuat total poin:', pointResult.error);
    } else {
      setTotalPoints((pointResult.data || []).reduce(
        (sum, row) => sum + Number(row.points || 0), 0
      ));
    }

    setLoading(false);
  }, [navigate, today]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const completedIds = useMemo(
    () => new Set(completedRows.map((row) => row.challenge_id)),
    [completedRows]
  );

  const completedToday = challenges.filter((item) => completedIds.has(item.id));
  const remainingPoints = challenges
    .filter((item) => !completedIds.has(item.id))
    .reduce((sum, item) => sum + Number(item.points || 0), 0);
  const earnedToday = completedToday.reduce((sum, item) => sum + Number(item.points || 0), 0);
  const allHistoryDates = useMemo(
    () => [...new Set(historyRows.map((row) => row.challenge_date))].sort().reverse(),
    [historyRows]
  );

  const streak = useMemo(() => {
    const activeDates = new Set(allHistoryDates);
    let cursor = today;
    if (!activeDates.has(cursor)) {
      const yesterday = new Date(`${today}T12:00:00+07:00`);
      yesterday.setDate(yesterday.getDate() - 1);
      cursor = toDateKey(yesterday);
      if (!activeDates.has(cursor)) return 0;
    }

    let count = 0;
    const date = new Date(`${cursor}T12:00:00+07:00`);
    while (activeDates.has(toDateKey(date))) {
      count += 1;
      date.setDate(date.getDate() - 1);
    }
    return count;
  }, [allHistoryDates, today]);

  const monthCells = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return [
      ...Array(firstWeekday).fill(null),
      ...Array.from({ length: daysInMonth }, (_, index) => index + 1)
    ];
  }, [monthCursor]);

  const historyByDate = useMemo(() => {
    const grouped = new Map();
    historyRows.forEach((row) => {
      if (!grouped.has(row.challenge_date)) grouped.set(row.challenge_date, []);
      grouped.get(row.challenge_date).push(row);
    });
    return grouped;
  }, [historyRows]);

  async function completeChallenge(challengeId) {
    if (!user || claimingId) return;
    setClaimingId(challengeId);
    setNotice('');
    setError('');

    const { data, error: rpcError } = await supabase.rpc('complete_daily_challenge', {
      p_challenge_id: challengeId
    });

    if (rpcError) {
      console.error('Gagal menyelesaikan tantangan:', rpcError);
      setError(rpcError.message || 'Tantangan gagal diselesaikan. Silakan coba lagi.');
      setClaimingId(null);
      return;
    }

    if (data?.already_completed) {
      setNotice('Tantangan ini sudah kamu selesaikan hari ini.');
    } else if (data?.success) {
      setNotice(`Hebat! Kamu mendapatkan ${data.points} poin.`);
    } else {
      setNotice(data?.message || 'Status tantangan berhasil diperbarui.');
    }

    await loadPage();
    setClaimingId(null);
  }

  async function logout() {
    const { error: logoutError } = await supabase.auth.signOut();
    if (logoutError) {
      setError(logoutError.message);
      return;
    }
    navigate('/login', { replace: true });
  }



  if (loading) {
    return (
      <div className="daily-page daily-loading-page">
        <LoaderCircle className="daily-spinner" size={30} />
        <p>Memuat tantangan harian...</p>
      </div>
    );
  }

  return (
    <div className="daily-page">
      <EtikaNavbar
        userName={userName}
        totalPoints={totalPoints}
        onLogout={logout}
      />

      <main className="daily-main">
        <section className="daily-intro">
          <div>
            <span className="daily-eyebrow">PRAKTIKKAN KEBAIKAN</span>
            <h1>Hal baik hari ini, kebiasaan baik esok.</h1>
            <p>Tiga misi sederhana. Dampak yang lebih besar dari yang kamu kira.</p>
          </div>
          <span className="daily-current-date">{formatLongDate(today).replace(/^\w/, (c) => c.toUpperCase())}</span>
        </section>

        <section className="daily-progress-banner">
          <div>
            <h2>{completedToday.length > 0 ? 'Satu langkah sudah kamu lakukan. Lanjutkan!' : 'Mulai satu kebaikan hari ini!'}</h2>
            <p>{completedToday.length} dari {challenges.length} misi selesai <span>•</span> {earnedToday} poin sudah didapat hari ini</p>
          </div>
          <div className="daily-remaining">
            <strong>+{remainingPoints} poin</strong>
            <small>masih bisa kamu raih</small>
          </div>
        </section>

        {error && <div className="daily-alert daily-alert-error">{error}</div>}
        {notice && <div className="daily-alert daily-alert-success">{notice}</div>}

        <div className="daily-content-grid">
          <section className="daily-missions-section">
            <h2 className="daily-section-title">Misi hari ini</h2>
            {challenges.length === 0 ? (
              <div className="daily-empty">
                <Target size={30} />
                <h3>Belum ada misi aktif</h3>
                <p>Tantangan baru akan muncul di sini.</p>
              </div>
            ) : (
              <div className="daily-mission-list">
                {challenges.map((challenge) => {
                  const isDone = completedIds.has(challenge.id);
                  return (
                    <article
                      className={`daily-mission-card ${isDone ? 'is-complete' : ''} ${!isDone ? 'is-clickable' : ''}`}
                      key={challenge.id}
                      onClick={() => {
                        if (!isDone && !claimingId) completeChallenge(challenge.id);
                      }}
                      onKeyDown={(event) => {
                        if (!isDone && !claimingId && (event.key === 'Enter' || event.key === ' ')) {
                          event.preventDefault();
                          completeChallenge(challenge.id);
                        }
                      }}
                      role="button"
                      tabIndex={isDone ? -1 : 0}
                      aria-label={isDone ? `${challenge.title}, sudah selesai` : `Tandai selesai: ${challenge.title}`}
                      aria-disabled={isDone || Boolean(claimingId)}
                    >
                      <div className={`daily-check ${isDone ? 'checked' : ''}`}>
                        {isDone && <Check size={18} strokeWidth={3} />}
                      </div>
                      <div className="daily-mission-content">
                        <span className="daily-category">{challenge.category}</span>
                        <h3>{challenge.title}</h3>
                        <p>{challenge.description}</p>
                        <small>{isDone ? 'Selesai hari ini. Terima kasih sudah melakukan kebaikan!' : 'Lakukan di dunia nyata, lalu tandai di sini.'}</small>
                      </div>
                      <div className="daily-mission-action">
                        <strong>+{challenge.points} poin</strong>
                        {isDone ? (
                          <span className="daily-done-label"><Check size={15} /> Selesai</span>
                        ) : (
                          <button
                            type="button"
                            className="daily-complete-button"
                            onClick={(event) => {
                              event.stopPropagation();
                              completeChallenge(challenge.id);
                            }}
                            disabled={Boolean(claimingId)}
                          >
                            {claimingId === challenge.id ? <LoaderCircle size={15} className="daily-spinner" /> : null}
                            {claimingId === challenge.id ? 'Menyimpan...' : 'Tandai Selesai'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="daily-sidebar">
            <section className="daily-calendar-card">
              <div className="daily-streak">
                <strong>{streak}</strong>
                <div><h3>hari berturut-turut</h3><p>Kebiasaan baikmu terus tumbuh.</p></div>
              </div>
              <div className="daily-calendar-heading">
                <h3>{MONTHS[monthCursor.getMonth()]} {monthCursor.getFullYear()}</h3>
                <div>
                  <button aria-label="Bulan sebelumnya" onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))}><ChevronLeft size={17} /></button>
                  <button aria-label="Bulan berikutnya" onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))}><ChevronRight size={17} /></button>
                </div>
              </div>
              <div className="daily-calendar-grid">
                {WEEKDAYS.map((day) => <span className="daily-weekday" key={day}>{day}</span>)}
                {monthCells.map((day, index) => {
                  if (!day) return <span className="daily-calendar-empty" key={`empty-${index}`} />;
                  const key = toDateKey(new Date(monthCursor.getFullYear(), monthCursor.getMonth(), day));
                  const active = historyByDate.has(key);
                  const isToday = key === today;
                  return (
                    <span
                      key={key}
                      className={`daily-calendar-day ${active ? 'active-day' : ''} ${isToday ? 'today' : ''}`}
                      title={active ? `${historyByDate.get(key).length} misi selesai` : ''}
                    >{day}</span>
                  );
                })}
              </div>
              <p className="daily-calendar-legend"><span /> Aktif sejak {allHistoryDates.length ? formatLongDate([...allHistoryDates].sort()[0]) : 'belum ada aktivitas'}</p>
            </section>

            <section className="daily-honesty-card">
              <div className="daily-honesty-icon"><Heart size={19} /></div>
              <h3>Bukan hanya tentang poin.</h3>
              <p>Tandai misi setelah benar-benar kamu lakukan. Kejujuran juga bagian dari perjalananmu.</p>
            </section>
          </aside>
        </div>

        <section className="daily-history-card">
          <div className="daily-history-heading">
            <h2>Jejak kebaikanmu</h2>
            <span>Riwayat tantangan</span>
          </div>
          {historyRows.length === 0 ? (
            <p className="daily-history-empty">Belum ada tantangan yang diselesaikan. Yuk, mulai hari ini!</p>
          ) : (
            <div className="daily-history-list">
              {allHistoryDates.slice(0, 7).map((date) => {
                const rows = historyByDate.get(date) || [];
                const names = rows.map((row) => row.daily_challenges?.category || row.daily_challenges?.title || 'Tantangan').join(', ');
                const points = rows.reduce((sum, row) => sum + Number(row.daily_challenges?.points || 0), 0);
                return (
                  <div className="daily-history-row" key={date}>
                    <strong>{formatLongDate(date)}</strong>
                    <span>{rows.length} misi selesai · {names}</span>
                    <b>+{points} poin</b>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="daily-bottom-row">
          <p>Kebaikan terasa lebih seru saat tumbuh bersama.</p>
          <span className="daily-leaderboard-button is-disabled" aria-disabled="true">Leaderboard segera hadir</span>
        </div>
      </main>

      <footer className="materials-footer daily-footer">
        <Link to="/" className="materials-footer-brand">
          <span className="materials-footer-mark"><BookOpen size={23} strokeWidth={2.5} /></span>
          <strong>EtikaKu</strong>
        </Link>
        <p>© 2026 EtikaKu. Kebaikan kecil, dampak besar.</p>
      </footer>
    </div>
  );
}

export default DailyChallenges;
