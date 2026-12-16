import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import EtikaNavbar from '../../components/layout/EtikaNavbar';
import {
  Award,
  BookOpen,
  Clock3,
  Flag,
  Globe,
  Heart,
  Leaf,
  Scale,
  ShieldCheck,
  Star,
  LockKeyhole,
  CheckCircle2,
  ArrowRight,
  LoaderCircle,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import './achievements.css';

const iconMap = {
  clock: Clock3,
  'shield-check': ShieldCheck,
  heart: Heart,
  star: Star,
  flag: Flag,
  'book-open': BookOpen,
  scale: Scale,
  leaf: Leaf,
  globe: Globe
};

const levels = [
  { name: 'Pemula', min: 0 },
  { name: 'Penjelajah', min: 250 },
  { name: 'Praktisi', min: 600 },
  { name: 'Pembelajar', min: 1000 },
  { name: 'Teladan', min: 1500 },
  { name: 'Inspirator', min: 2200 },
  { name: 'Pelopor', min: 3000 },
  { name: 'Bijaksana', min: 4000 },
  { name: 'Panutan Etika', min: 5500 }
];

function getJakartaDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function calculateStreak(dateRows) {
  const dates = new Set((dateRows || []).map((row) => row.challenge_date).filter(Boolean));
  if (!dates.size) return 0;

  const today = getJakartaDate();
  let cursor = today;

  if (!dates.has(cursor)) {
    const yesterday = new Date(`${today}T12:00:00+07:00`);
    yesterday.setDate(yesterday.getDate() - 1);
    cursor = [
      yesterday.getFullYear(),
      String(yesterday.getMonth() + 1).padStart(2, '0'),
      String(yesterday.getDate()).padStart(2, '0')
    ].join('-');
  }

  let streak = 0;
  const date = new Date(`${cursor}T12:00:00+07:00`);

  while (dates.has([
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-'))) {
    streak += 1;
    date.setDate(date.getDate() - 1);
  }

  return streak;
}

function formatDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta'
  }).format(new Date(value));
}

function Achievements() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [profile, setProfile] = useState(null);
  const [totalPoints, setTotalPoints] = useState(0);
  const [achievementRows, setAchievementRows] = useState([]);
  const [unlockedRows, setUnlockedRows] = useState([]);
  const [metrics, setMetrics] = useState({
    quizScore: 0,
    materials: 0,
    kindness: 0,
    streak: 0,
    environment: 0,
    totalMaterials: 0
  });
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    let active = true;

    async function loadAchievements() {
      setLoading(true);
      setErrorMessage('');

      const { data: authData, error: authError } = await supabase.auth.getUser();
      const currentUser = authData?.user;

      if (authError || !currentUser) {
        navigate('/login', { replace: true });
        return;
      }

      const [
        profileResult,
        pointsResult,
        achievementsResult,
        unlockedResult,
        materialProgressResult,
        quizResult,
        dailyProgressResult,
        dailyChallengesResult,
        materialsResult,
        simulationResult
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, username, avatar_url')
          .eq('id', currentUser.id)
          .maybeSingle(),
        supabase
          .from('user_point_transactions')
          .select('points')
          .eq('user_id', currentUser.id),
        supabase
          .from('achievements')
          .select('id, code, name, description, icon, requirement_type, requirement_value, sort_order')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('user_achievements')
          .select('achievement_id, unlocked_at')
          .eq('user_id', currentUser.id),
        supabase
          .from('material_progress')
          .select('material_id')
          .eq('user_id', currentUser.id),
        supabase
          .from('quiz_attempts')
          .select('score')
          .eq('user_id', currentUser.id),
        supabase
          .from('user_daily_challenges')
          .select('challenge_id, challenge_date')
          .eq('user_id', currentUser.id),
        supabase
          .from('daily_challenges')
          .select('id, category'),
        supabase
          .from('materials')
          .select('id')
          .eq('is_published', true),
        supabase
          .from('simulation_attempts')
          .select('case_id')
          .eq('user_id', currentUser.id)
      ]);

      if (!active) return;

      const results = [
        profileResult,
        pointsResult,
        achievementsResult,
        unlockedResult,
        materialProgressResult,
        quizResult,
        dailyProgressResult,
        dailyChallengesResult,
        materialsResult,
        simulationResult
      ];
      const failed = results.find((result) => result.error);

      if (failed) {
        console.error('Gagal memuat data pencapaian:', failed.error);
        setErrorMessage('Sebagian data pencapaian gagal dimuat. Periksa kebijakan akses tabel Supabase.');
      }

      const pointRows = pointsResult.data || [];
      const progressRows = materialProgressResult.data || [];
      const quizRows = quizResult.data || [];
      const dailyRows = dailyProgressResult.data || [];
      const challengeRows = dailyChallengesResult.data || [];
      const publishedMaterials = materialsResult.data || [];

      const challengeCategory = new Map(
        challengeRows.map((challenge) => [challenge.id, challenge.category])
      );
      const kindnessCount = dailyRows.filter(
        (row) => challengeCategory.get(row.challenge_id) === 'Kepedulian'
      ).length;
      const environmentCount = dailyRows.filter(
        (row) => challengeCategory.get(row.challenge_id) === 'Lingkungan'
      ).length;

      const distinctMaterialCount = new Set(
        progressRows.map((row) => row.material_id).filter(Boolean)
      ).size;

      setProfile({
        name:
          profileResult.data?.full_name ||
          profileResult.data?.username ||
          currentUser.user_metadata?.full_name ||
          currentUser.user_metadata?.name ||
          currentUser.email?.split('@')[0] ||
          'Pengguna',
        avatar: profileResult.data?.avatar_url || ''
      });

      setTotalPoints(
        pointRows.reduce((sum, row) => sum + Number(row.points || 0), 0)
      );
      setAchievementRows(achievementsResult.data || []);
      setUnlockedRows(unlockedResult.data || []);
      setMetrics({
        quizScore: quizRows.reduce(
          (highest, row) => Math.max(highest, Number(row.score || 0)),
          0
        ),
        materials: distinctMaterialCount,
        kindness: kindnessCount,
        streak: calculateStreak(dailyRows),
        environment: environmentCount,
        totalMaterials: publishedMaterials.length
      });

      setLoading(false);
    }

    loadAchievements();

    return () => {
      active = false;
    };
  }, [navigate]);

  const unlockedById = useMemo(
    () => new Map(unlockedRows.map((row) => [row.achievement_id, row])),
    [unlockedRows]
  );

  const achievementCards = useMemo(() => {
    return achievementRows.map((achievement) => {
      const unlocked = unlockedById.get(achievement.id);
      let current = 0;
      let target = Number(achievement.requirement_value || 1);
      let measurable = true;
      let progressLabel = '';

      switch (achievement.requirement_type) {
        case 'quiz_score':
          current = metrics.quizScore;
          progressLabel = `Nilai terbaik ${current}/${target}`;
          break;
        case 'completed_materials':
          current = metrics.materials;
          progressLabel = `${current}/${target} materi`;
          break;
        case 'kindness_challenges':
          current = metrics.kindness;
          progressLabel = `${current}/${target} misi kepedulian`;
          break;
        case 'daily_streak':
          current = metrics.streak;
          progressLabel = `${current}/${target} hari berturut-turut`;
          break;
        case 'environment_challenges':
          current = metrics.environment;
          progressLabel = `${current}/${target} misi lingkungan`;
          break;
        case 'all_digital_materials':
          current = metrics.materials;
          target = metrics.totalMaterials;
          measurable = target > 0;
          progressLabel = measurable
            ? `${current}/${target} materi`
            : 'Belum ada materi yang diterbitkan';
          break;
        case 'integrity_simulations':
        case 'justice_cases':
          measurable = false;
          progressLabel = 'Menunggu data simulasi';
          break;
        default:
          measurable = false;
          progressLabel = 'Progres belum tersedia';
      }

      const Icon = iconMap[achievement.icon] || Award;
      const percentage = measurable && target > 0
        ? Math.min(100, Math.round((current / target) * 100))
        : 0;

      return {
        ...achievement,
        Icon,
        unlocked: Boolean(unlocked),
        unlockedAt: unlocked?.unlocked_at,
        current,
        target,
        measurable,
        percentage,
        progressLabel
      };
    });
  }, [achievementRows, unlockedById, metrics]);

  const unlockedCount = achievementCards.filter((item) => item.unlocked).length;
  const currentLevelIndex = levels.reduce(
    (index, level, i) => (totalPoints >= level.min ? i : index),
    0
  );
  const currentLevel = levels[currentLevelIndex];
  const nextLevel = levels[currentLevelIndex + 1];
  const levelProgress = nextLevel
    ? Math.min(100, Math.max(0, ((totalPoints - currentLevel.min) / (nextLevel.min - currentLevel.min)) * 100))
    : 100;
  const pointsToNext = nextLevel ? Math.max(0, nextLevel.min - totalPoints) : 0;

  const visibleAchievements = achievementCards.filter((item) => {
    if (filter === 'unlocked') return item.unlocked;
    if (filter === 'locked') return !item.unlocked;
    return true;
  });

  async function handleLogout() {
    const { error: logoutError } = await supabase.auth.signOut();
    if (logoutError) {
      setErrorMessage(logoutError.message);
      return;
    }
    navigate('/login', { replace: true });
  }

  const displayName = profile?.name || 'Pengguna';
  const initial = displayName.charAt(0).toUpperCase();

  if (loading) {
    return (
      <div className="achievements-loading">
        <LoaderCircle size={30} className="achievements-spinner" />
        <p>Memuat poin dan pencapaian...</p>
      </div>
    );
  }

  return (
    <div className="achievements-page">
      <EtikaNavbar
        userName={displayName.split(' ')[0]}
        totalPoints={totalPoints}
        onLogout={handleLogout}
      />

      <main className="achievements-main">
        <section className="achievements-heading">
          <div>
            <p className="achievements-eyebrow">RAYAKAN SETIAP USAHA</p>
            <h1>Perjalanan baikmu, terlihat di sini.</h1>
          </div>
          <span className="achievements-count">
            {unlockedCount} dari {achievementCards.length} lencana terbuka
          </span>
        </section>

        {errorMessage && (
          <div className="achievements-alert" role="status">{errorMessage}</div>
        )}

        <section className="achievements-overview">
          <article className="achievements-total-card">
            <span className="overview-label">TOTAL POIN</span>
            <strong>{totalPoints.toLocaleString('id-ID')}</strong>
            <small><Star size={14} fill="currentColor" /> Poin dari aktivitasmu di EtikaKu</small>
          </article>

          <article className="achievements-level-card">
            <div className="level-card-top">
              <h2>Level {currentLevelIndex + 1} · {currentLevel.name}</h2>
              <span>{nextLevel ? `Berikutnya: ${nextLevel.name}` : 'Level tertinggi'}</span>
            </div>
            <p>
              {nextLevel
                ? `${pointsToNext.toLocaleString('id-ID')} poin lagi menuju Level ${currentLevelIndex + 2}. Terus belajar dan praktikkan!`
                : 'Kamu sudah mencapai level tertinggi. Pertahankan kebiasaan baikmu!'}
            </p>
            <div
              className="level-progress-track"
              role="progressbar"
              aria-valuenow={Math.round(levelProgress)}
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span style={{ width: `${levelProgress}%` }} />
            </div>
            <div className="level-progress-labels">
              <span>{currentLevel.min.toLocaleString('id-ID')} poin</span>
              <span>{nextLevel ? `${nextLevel.min.toLocaleString('id-ID')} poin` : 'Maksimum'}</span>
            </div>
          </article>
        </section>

        <section className="achievement-collection">
          <div className="achievement-section-heading">
            <h2>Koleksi pencapaianmu</h2>
            <div className="achievement-filters" aria-label="Filter pencapaian">
              <button className={filter === 'all' ? 'selected' : ''} onClick={() => setFilter('all')}>Semua lencana</button>
              <button className={filter === 'unlocked' ? 'selected' : ''} onClick={() => setFilter('unlocked')}>Terbuka</button>
              <button className={filter === 'locked' ? 'selected' : ''} onClick={() => setFilter('locked')}>Terkunci</button>
            </div>
          </div>

          {visibleAchievements.length === 0 ? (
            <div className="achievements-empty">
              Belum ada lencana pada kategori ini.
            </div>
          ) : (
            <div className="achievement-grid">
              {visibleAchievements.map((achievement) => {
                const Icon = achievement.Icon;
                return (
                  <article
                    className={`achievement-card ${achievement.unlocked ? 'is-unlocked' : 'is-locked'}`}
                    key={achievement.id}
                  >
                    <div className={`achievement-icon ${achievement.unlocked ? `icon-${achievement.icon}` : ''}`}>
                      {achievement.unlocked ? <Icon size={34} strokeWidth={1.8} /> : <LockKeyhole size={31} strokeWidth={1.7} />}
                    </div>
                    <div className="achievement-card-content">
                      <h3>{achievement.name}</h3>
                      <p>{achievement.description}</p>
                      {achievement.unlocked ? (
                        <span className="achievement-status unlocked-status">
                          <CheckCircle2 size={13} /> Terbuka · {formatDate(achievement.unlockedAt)}
                        </span>
                      ) : (
                        <>
                          <span className="achievement-status locked-status">
                            <LockKeyhole size={12} /> Terkunci · {achievement.progressLabel}
                          </span>
                          {achievement.measurable && (
                            <div className="achievement-mini-track">
                              <span style={{ width: `${achievement.percentage}%` }} />
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>


      </main>

      <footer className="achievements-footer">
        <Link to="/" className="achievements-footer-brand">
          <span className="achievements-brand-mark"><BookOpen size={21} /></span>
          <strong>EtikaKu</strong>
        </Link>
        <p>© 2026 EtikaKu. Kebaikan kecil, dampak besar.</p>
      </footer>
    </div>
  );
}

export default Achievements;
