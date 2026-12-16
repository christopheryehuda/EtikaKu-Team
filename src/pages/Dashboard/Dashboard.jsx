import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Brain,
  Target,
  ArrowRight,
  Star,
  Handshake,
  MessageCircle,
  CalendarCheck,
  Scale,
  HeartHandshake,
  Users,
  ShieldCheck,
  Award,
  CalendarDays,
  ClipboardList,
  Trophy,
} from 'lucide-react';

import { supabase } from '../../lib/supabase';
import EtikaNavbar from '../../components/layout/EtikaNavbar';
import './dashboard.css';
import './dashboard-quiz-history.css';
import './dashboard-daily-challenge.css';

const valueIcons = [
  Handshake,
  MessageCircle,
  CalendarCheck,
  Users,
  Scale,
  HeartHandshake,
  ShieldCheck,
  Brain,
  Award
];

function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState('user');
  const [loading, setLoading] = useState(true);
  const [progressLoading, setProgressLoading] = useState(true);
  const [learningProgress, setLearningProgress] = useState([]);
  const [totalLessons, setTotalLessons] = useState(0);
  const [totalCompleted, setTotalCompleted] = useState(0);
  const [nextMaterial, setNextMaterial] = useState(null);
  const [nextMaterialValueName, setNextMaterialValueName] = useState('');
  const [quizHistory, setQuizHistory] = useState([]);
  const [quizHistoryLoading, setQuizHistoryLoading] = useState(true);
  const [totalPoints, setTotalPoints] = useState(0);
  const [pointsLoading, setPointsLoading] = useState(true);
  const [dailySummary, setDailySummary] = useState({ total: 0, completed: 0, earned: 0, streak: 0 });
  const [dailySummaryLoading, setDailySummaryLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadDashboard = async () => {
      const { data: userData, error: userError } = await supabase.auth.getUser();

      if (userError || !userData?.user) {
        navigate('/login', { replace: true });
        return;
      }

      if (!isMounted) return;
      setUser(userData.user);

      // Ambil role akun dari profil Supabase.
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userData.user.id)
        .maybeSingle();

      if (!isMounted) return;

      if (profileError) {
        console.error('Gagal memuat role pengguna:', profileError);
        setUserRole('user');
      } else {
        setUserRole(profileData?.role || 'user');
      }

      setLoading(false);

      const { data: pointRows, error: pointsError } = await supabase
        .from('user_point_transactions')
        .select('points')
        .eq('user_id', userData.user.id);

      if (!isMounted) return;

      if (pointsError) {
        console.error('Gagal memuat total poin:', pointsError);
        setTotalPoints(0);
      } else {
        const pointTotal = (pointRows || []).reduce(
          (total, row) => total + Number(row.points || 0),
          0
        );
        setTotalPoints(pointTotal);
      }
      setPointsLoading(false);

      const todayParts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(new Date());
      const todayValues = Object.fromEntries(todayParts.map((part) => [part.type, part.value]));
      const jakartaToday = `${todayValues.year}-${todayValues.month}-${todayValues.day}`;

      const [dailyChallengesResult, dailyTodayResult, dailyHistoryResult] = await Promise.all([
        supabase
          .from('daily_challenges')
          .select('id, points')
          .eq('is_active', true),
        supabase
          .from('user_daily_challenges')
          .select('challenge_id, challenge_date')
          .eq('user_id', userData.user.id)
          .eq('challenge_date', jakartaToday),
        supabase
          .from('user_daily_challenges')
          .select('challenge_date')
          .eq('user_id', userData.user.id)
          .order('challenge_date', { ascending: false })
      ]);

      if (!isMounted) return;

      if (dailyChallengesResult.error || dailyTodayResult.error || dailyHistoryResult.error) {
        console.error(
          'Gagal memuat ringkasan tantangan harian:',
          dailyChallengesResult.error || dailyTodayResult.error || dailyHistoryResult.error
        );
      } else {
        const dailyChallenges = dailyChallengesResult.data || [];
        const dailyCompletedRows = dailyTodayResult.data || [];
        const completedIds = new Set(dailyCompletedRows.map((row) => row.challenge_id));
        const earnedToday = dailyChallenges
          .filter((challenge) => completedIds.has(challenge.id))
          .reduce((sum, challenge) => sum + Number(challenge.points || 0), 0);

        const activeDates = new Set((dailyHistoryResult.data || []).map((row) => row.challenge_date));
        let streakCursor = jakartaToday;
        if (!activeDates.has(streakCursor)) {
          const yesterday = new Date(`${jakartaToday}T12:00:00+07:00`);
          yesterday.setDate(yesterday.getDate() - 1);
          streakCursor = [
            yesterday.getFullYear(),
            String(yesterday.getMonth() + 1).padStart(2, '0'),
            String(yesterday.getDate()).padStart(2, '0')
          ].join('-');
        }

        let streakCount = 0;
        if (activeDates.has(streakCursor)) {
          const streakDate = new Date(`${streakCursor}T12:00:00+07:00`);
          while (activeDates.has([
            streakDate.getFullYear(),
            String(streakDate.getMonth() + 1).padStart(2, '0'),
            String(streakDate.getDate()).padStart(2, '0')
          ].join('-'))) {
            streakCount += 1;
            streakDate.setDate(streakDate.getDate() - 1);
          }
        }

        setDailySummary({
          total: dailyChallenges.length,
          completed: dailyCompletedRows.length,
          earned: earnedToday,
          streak: streakCount
        });
      }
      setDailySummaryLoading(false);

      const [valuesResult, materialsResult, progressResult, activityResult] = await Promise.all([
        supabase
          .from('ethics_values')
          .select('id, name, slug, display_order')
          .order('display_order', { ascending: true }),
        supabase
          .from('materials')
          .select('id, title, slug, description, duration_minutes, display_order, ethics_value_id')
          .eq('is_published', true),
        supabase
          .from('material_progress')
          .select('material_id')
          .eq('user_id', userData.user.id),
        supabase
          .from('user_material_activity')
          .select('material_id, last_viewed_at')
          .eq('user_id', userData.user.id)
          .order('last_viewed_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      ]);

      if (!isMounted) return;

      if (valuesResult.error || materialsResult.error) {
        console.error(
          'Gagal memuat ringkasan pembelajaran:',
          valuesResult.error || materialsResult.error
        );
        setProgressLoading(false);
        return;
      }

      const values = valuesResult.data || [];
      const materials = materialsResult.data || [];
      const completedRows = progressResult.error ? [] : (progressResult.data || []);
      const completedIds = new Set(completedRows.map((item) => item.material_id));

      // Susun materi berdasarkan urutan nilai etika dan urutan materi.
      const orderedMaterials = values.flatMap((value) =>
        materials
          .filter((material) => material.ethics_value_id === value.id)
          .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
          .map((material) => ({
            ...material,
            valueName: value.name
          }))
      );

      // Utamakan materi terakhir yang dibuka selama belum ditandai selesai.
      // Jika belum ada riwayat atau materi terakhir sudah selesai,
      // tampilkan materi pertama yang belum selesai.
      const lastViewedId = activityResult.error
        ? null
        : activityResult.data?.material_id;

      if (activityResult.error) {
        console.warn(
          'Riwayat materi terakhir belum dapat dimuat:',
          activityResult.error.message
        );
      }

      const lastViewedMaterial = orderedMaterials.find(
        (material) => material.id === lastViewedId
      );

      const firstUncompletedMaterial = orderedMaterials.find(
        (material) => !completedIds.has(material.id)
      );

      const recommendedMaterial =
        lastViewedMaterial && !completedIds.has(lastViewedMaterial.id)
          ? lastViewedMaterial
          : firstUncompletedMaterial;

      setNextMaterial(recommendedMaterial || null);
      setNextMaterialValueName(recommendedMaterial?.valueName || '');

      const progressByValue = values.map((value, index) => {
        const valueMaterials = materials.filter(
          (material) => material.ethics_value_id === value.id
        );
        const completedCount = valueMaterials.filter(
          (material) => completedIds.has(material.id)
        ).length;

        return {
          ...value,
          total: valueMaterials.length,
          completed: completedCount,
          percentage: valueMaterials.length
            ? Math.round((completedCount / valueMaterials.length) * 100)
            : 0,
          icon: valueIcons[index % valueIcons.length]
        };
      });

      setLearningProgress(progressByValue);
      setTotalLessons(materials.length);
      setTotalCompleted(materials.filter((item) => completedIds.has(item.id)).length);
      setProgressLoading(false);

      // Ambil lima percobaan kuis terakhir milik pengguna yang sedang login.
      const { data: attemptsData, error: attemptsError } = await supabase
        .from('quiz_attempts')
        .select('id, quiz_id, score, correct_count, total_questions, completed_at')
        .eq('user_id', userData.user.id)
        .order('completed_at', { ascending: false })
        .limit(5);

      if (!isMounted) return;

      if (attemptsError) {
        console.error('Gagal memuat riwayat kuis:', attemptsError);
        setQuizHistory([]);
        setQuizHistoryLoading(false);
        return;
      }

      const attempts = attemptsData || [];
      const quizIds = [...new Set(attempts.map((item) => item.quiz_id).filter(Boolean))];

      if (quizIds.length === 0) {
        setQuizHistory([]);
        setQuizHistoryLoading(false);
        return;
      }

      const { data: quizzesData, error: quizzesError } = await supabase
        .from('quizzes')
        .select('id, title')
        .in('id', quizIds);

      if (!isMounted) return;

      if (quizzesError) {
        console.error('Gagal memuat nama kuis:', quizzesError);
      }

      const quizTitleById = new Map(
        (quizzesData || []).map((item) => [item.id, item.title])
      );

      setQuizHistory(
        attempts.map((attempt) => ({
          ...attempt,
          quizTitle: quizTitleById.get(attempt.quiz_id) || 'Kuis EtikaKu'
        }))
      );
      setQuizHistoryLoading(false);
    };

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      alert('Gagal logout: ' + error.message);
      return;
    }
    navigate('/login', { replace: true });
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-logo"><BookOpen size={25} /></div>
        <p>Memuat Dashboard...</p>
      </div>
    );
  }

  const fullName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Pengguna';
  const firstName = fullName.split(' ')[0];
  const avatarLetter = firstName.charAt(0).toUpperCase();
  const today = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());
  const overallPercentage = totalLessons
    ? Math.round((totalCompleted / totalLessons) * 100)
    : 0;



  return (
    <div className="dashboard-page">
      <EtikaNavbar
        userName={firstName}
        totalPoints={pointsLoading ? 0 : totalPoints}
        onLogout={handleLogout}
      />

      <main className="dashboard-main">
        <section className="dashboard-welcome">
          <div>
            <p className="welcome-date"><CalendarDays size={15} />{today}</p>
            <h1>Halo, {firstName}! 👋</h1>
            <p className="welcome-subtitle">
              Siap berbuat baik hari ini? Yuk, lanjutkan perjalanan membangun karakter positif bersama EtikaKu.
            </p>
          </div>
          <div className="welcome-illustration">
            <div className="illustration-circle">
              <BookOpen size={54} />
              <span className="illustration-spark spark-one">✦</span>
              <span className="illustration-spark spark-two">✧</span>
            </div>
          </div>
        </section>

        {userRole === 'admin' && (
          <section className="dashboard-panel" style={{ marginBottom: '24px' }}>
            <div className="panel-heading">
              <div>
                <h2><ShieldCheck size={20} style={{ verticalAlign: 'middle', marginRight: '8px' }} />Panel Admin</h2>
                <p>Kelola konten dan aktivitas pembelajaran EtikaKu.</p>
              </div>
              <Link to="/admin" className="primary-action">
                Buka Admin <ArrowRight size={16} />
              </Link>
            </div>
          </section>
        )}

        <section className="dashboard-stats dashboard-stats-simple">
          <article className="dashboard-stat-card">
            <div className="stat-icon green"><BookOpen size={22} /></div>
            <div>
              <span>Materi Selesai</span>
              <h3>{progressLoading ? '...' : totalCompleted}</h3>
              <small>Materi yang sudah dituntaskan</small>
            </div>
          </article>
          <article className="dashboard-stat-card">
            <div className="stat-icon blue"><Star size={22} /></div>
            <div>
              <span>Total Pembelajaran</span>
              <h3>{progressLoading ? '...' : totalLessons}</h3>
              <small>Materi tersedia di EtikaKu</small>
            </div>
          </article>
        </section>

        <div className="dashboard-content-grid dashboard-content-simple">
          <section className="dashboard-panel continue-panel">
            <div className="panel-heading">
              <div>
                <h2>Lanjutkan Belajar</h2>
                <p>Terus tambah wawasan tentang etika.</p>
              </div>
              <Link to="/materials" className="panel-text-link">
                Lihat semua <ArrowRight size={15} />
              </Link>
            </div>

            <div className="continue-content">
              <div className="continue-icon"><BookOpen size={30} /></div>
              <div className="continue-info">
                <span className="content-category">
                  {progressLoading
                    ? 'MENYIAPKAN PEMBELAJARAN'
                    : nextMaterial
                      ? (totalCompleted > 0 ? 'LANJUTKAN PERJALANANMU' : 'MULAI DARI SINI')
                      : 'HEBAT!'}
                </span>

                {progressLoading ? (
                  <>
                    <h3>Memuat rekomendasi materi...</h3>
                    <p>Sebentar ya, kami sedang menyiapkan pembelajaran untukmu.</p>
                  </>
                ) : nextMaterial ? (
                  <>
                    <h3>{nextMaterial.title}</h3>
                    <p>
                      {nextMaterialValueName}
                      {nextMaterial.description ? ` — ${nextMaterial.description}` : ''}
                    </p>
                    <small className="continue-duration">
                      Durasi sekitar {nextMaterial.duration_minutes || 10} menit
                    </small>
                    <Link
                      to={`/materials/${nextMaterial.slug}`}
                      className="primary-action"
                    >
                      {totalCompleted > 0 ? 'Lanjutkan Belajar' : 'Mulai Belajar'}
                      <ArrowRight size={16} />
                    </Link>
                  </>
                ) : totalLessons > 0 ? (
                  <>
                    <h3>Semua pembelajaran sudah selesai!</h3>
                    <p>Kamu telah menuntaskan seluruh {totalLessons} materi EtikaKu. Pertahankan kebiasaan baikmu!</p>
                    <Link to="/materials" className="primary-action">
                      Lihat Semua Materi <ArrowRight size={16} />
                    </Link>
                  </>
                ) : (
                  <>
                    <h3>Materi belum tersedia</h3>
                    <p>Belum ada pembelajaran yang diterbitkan. Silakan cek kembali nanti.</p>
                    <Link to="/materials" className="primary-action">
                      Buka Materi <ArrowRight size={16} />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </section>

          <section className="dashboard-panel progress-panel">
            <div className="panel-heading">
              <div>
                <h2>Progress Pembelajaran</h2>
                <p>Perkembanganmu pada 9 nilai etika.</p>
              </div>
              <strong className="overall-progress-number">
                {progressLoading ? '...' : `${overallPercentage}%`}
              </strong>
            </div>

            <div className="overall-progress-track">
              <span style={{ width: `${overallPercentage}%` }} />
            </div>
            <p className="overall-progress-caption">
              {progressLoading
                ? 'Memuat progress pembelajaran...'
                : `${totalCompleted} dari ${totalLessons} materi telah selesai.`}
            </p>

            {progressLoading ? (
              <p className="progress-empty">Memuat rincian progress...</p>
            ) : learningProgress.length === 0 ? (
              <p className="progress-empty">Progress pembelajaran belum tersedia.</p>
            ) : (
              <div className="dashboard-value-progress-list">
                {learningProgress.map((value) => {
                  const Icon = value.icon;
                  return (
                    <Link
                      to={`/materials/nilai/${value.slug}`}
                      className="dashboard-value-progress-item"
                      key={value.id}
                      title={`Lihat pembelajaran ${value.name}`}
                    >
                      <div className="dashboard-value-progress-icon"><Icon size={18} /></div>
                      <div className="dashboard-value-progress-detail">
                        <div className="dashboard-value-progress-label">
                          <strong>{value.name}</strong>
                          <span>{value.completed}/{value.total}</span>
                        </div>
                        <div className="dashboard-value-progress-track">
                          <span style={{ width: `${value.percentage}%` }} />
                        </div>
                      </div>
                      <small>{value.percentage}%</small>
                      <ArrowRight className="value-progress-arrow" size={15} />
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <section className="dashboard-panel dashboard-daily-challenge-panel">
          <div className="panel-heading">
            <div>
              <h2>Tantangan Hari Ini</h2>
              <p>Bangun kebiasaan baik melalui tindakan sederhana.</p>
            </div>
            <Link to="/daily-challenges" className="panel-text-link">
              Buka tantangan <ArrowRight size={15} />
            </Link>
          </div>

          <div className="dashboard-daily-challenge-content">
            <div className="dashboard-daily-challenge-icon">
              <Target size={25} />
            </div>
            <div className="dashboard-daily-challenge-copy">
              <strong>
                {dailySummaryLoading
                  ? 'Memuat tantangan hari ini...'
                  : dailySummary.total > 0
                    ? `${dailySummary.completed} dari ${dailySummary.total} misi selesai`
                    : 'Belum ada misi aktif'}
              </strong>
              <span>
                {dailySummaryLoading
                  ? 'Mengambil progres dari akunmu.'
                  : `${dailySummary.earned} poin diperoleh hari ini · Streak ${dailySummary.streak} hari`}
              </span>
            </div>
            <Link to="/daily-challenges" className="dashboard-daily-challenge-button">
              {dailySummary.total > 0 && dailySummary.completed === dailySummary.total
                ? 'Lihat Progres'
                : 'Lanjutkan'} <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        <section className="dashboard-panel dashboard-quiz-history">
          <div className="panel-heading">
            <div>
              <h2>Riwayat Kuis</h2>
              <p>Lihat kembali hasil dari kuis yang pernah kamu kerjakan.</p>
            </div>
            <Link to="/quiz" className="panel-text-link">
              Kerjakan kuis <ArrowRight size={15} />
            </Link>
          </div>

          {quizHistoryLoading ? (
            <p className="dashboard-quiz-history-message">Memuat riwayat kuis...</p>
          ) : quizHistory.length === 0 ? (
            <div className="dashboard-quiz-history-empty">
              <div className="dashboard-quiz-history-empty-icon">
                <ClipboardList size={24} />
              </div>
              <div>
                <strong>Belum ada riwayat kuis</strong>
                <p>Setelah kamu menyelesaikan kuis, hasilnya akan muncul di sini.</p>
              </div>
              <Link to="/quiz" className="dashboard-quiz-history-action">
                Mulai Kuis <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <div className="dashboard-quiz-history-list">
              {quizHistory.map((attempt) => {
                const score = Number(attempt.score) || 0;
                const completedDate = attempt.completed_at
                  ? new Intl.DateTimeFormat('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    }).format(new Date(attempt.completed_at))
                  : 'Tanggal tidak tersedia';

                return (
                  <article className="dashboard-quiz-history-item" key={attempt.id}>
                    <div className="dashboard-quiz-history-icon">
                      <Trophy size={20} />
                    </div>
                    <div className="dashboard-quiz-history-info">
                      <strong>{attempt.quizTitle}</strong>
                      <span>{completedDate} · {attempt.correct_count}/{attempt.total_questions} jawaban benar</span>
                    </div>
                    <div className="dashboard-quiz-history-score">
                      <strong>{score}</strong>
                      <span>Nilai</span>
                    </div>
                    <Link
                      to={`/quiz/hasil/${attempt.id}`}
                      className="dashboard-quiz-history-detail"
                      aria-label={`Lihat hasil ${attempt.quizTitle}`}
                      title="Lihat hasil dan pembahasan"
                    >
                      <ArrowRight size={17} />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="dashboard-footer">
          <div className="footer-brand">
            <span className="brand-mark"><BookOpen size={23} strokeWidth={2.5} /></span>
            <strong>EtikaKu</strong>
          </div>
          <p className="footer-copyright">© 2026 EtikaKu. Kebaikan kecil, dampak besar.</p>
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;
