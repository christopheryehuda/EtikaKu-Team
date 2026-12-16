import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import EtikaNavbar from '../../components/layout/EtikaNavbar';
import {
  BookOpen, Brain, Star,
  ArrowRight, Search, ClipboardCheck, Handshake, MessageCircle,
  CalendarCheck, Scale, HeartHandshake, Users, Award, ShieldCheck
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import './quiz.css';

const icons = [Handshake, MessageCircle, CalendarCheck, Users, Scale, HeartHandshake, ShieldCheck, Brain, Award];
const colors = ['teal', 'purple', 'orange', 'green', 'pink', 'blue', 'indigo', 'gold', 'rose'];

export default function Quiz() {
  const navigate = useNavigate();
  const [userName, setUserName] = useState('Pengguna');
  const [totalPoints, setTotalPoints] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [counts, setCounts] = useState({});
  const [attempts, setAttempts] = useState({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData?.user) {
        navigate('/login', { replace: true });
        return;
      }

      const user = authData.user;
      const name = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Pengguna';
      if (active) setUserName(name.split(' ')[0]);

      const [quizResult, questionResult, attemptResult, pointsResult] = await Promise.all([
        supabase.from('quizzes').select('id, title, description').eq('is_published', true).order('title'),
        supabase.from('quiz_questions').select('quiz_id').eq('is_published', true),
        supabase.from('quiz_attempts').select('quiz_id, score').eq('user_id', user.id),
        supabase.from('user_point_transactions').select('points').eq('user_id', user.id)
      ]);

      if (!active) return;
      if (quizResult.error) {
        setError(quizResult.error.message);
        setLoading(false);
        return;
      }
      if (questionResult.error) {
        setError(questionResult.error.message);
        setLoading(false);
        return;
      }

      const nextCounts = {};
      (questionResult.data || []).forEach((row) => {
        nextCounts[row.quiz_id] = (nextCounts[row.quiz_id] || 0) + 1;
      });

      const nextAttempts = {};
      (attemptResult.data || []).forEach((row) => {
        if (!nextAttempts[row.quiz_id]) nextAttempts[row.quiz_id] = { count: 0, best: 0 };
        nextAttempts[row.quiz_id].count += 1;
        nextAttempts[row.quiz_id].best = Math.max(nextAttempts[row.quiz_id].best, row.score || 0);
      });

      setQuizzes(quizResult.data || []);
      setCounts(nextCounts);
      setAttempts(nextAttempts);

      if (pointsResult.error) {
        console.error('Gagal mengambil total poin:', pointsResult.error);
        setTotalPoints(0);
      } else {
        setTotalPoints((pointsResult.data || []).reduce(
          (sum, row) => sum + Number(row.points || 0), 0
        ));
      }

      setLoading(false);
    }

    load();
    return () => { active = false; };
  }, [navigate]);

  const filtered = useMemo(() => {
    const key = search.trim().toLowerCase();
    if (!key) return quizzes;
    return quizzes.filter((quiz) => `${quiz.title} ${quiz.description || ''}`.toLowerCase().includes(key));
  }, [quizzes, search]);

  const totalQuestions = quizzes.reduce((sum, quiz) => sum + (counts[quiz.id] || 0), 0);
  const totalAttempts = Object.values(attempts).reduce((sum, item) => sum + item.count, 0);

  async function logout() {
    const { error: logoutError } = await supabase.auth.signOut();
    if (logoutError) {
      alert(`Gagal logout: ${logoutError.message}`);
      return;
    }
    navigate('/login', { replace: true });
  }



  return (
    <div className="quiz-page">
      <EtikaNavbar
        userName={userName}
        totalPoints={totalPoints ?? 0}
        onLogout={logout}
      />

      <main className="quiz-main">
        <section className="quiz-hero">
          <div>
            <span className="quiz-eyebrow">UJI PEMAHAMAN ETIKAKU</span>
            <h1>Ukur Pemahaman, Bangun Karakter.</h1>
            <p>Uji pemahamanmu tentang sembilan nilai etika melalui kuis singkat. Pelajari setiap nilai dan terapkan dalam kehidupan sehari-hari.</p>
          </div>
          <div className="quiz-hero-art"><div className="quiz-hero-circle"><Brain size={49} /><span>✓</span></div></div>
        </section>

        <section className="quiz-summary">
          <div className="quiz-summary-icon"><ClipboardCheck size={25} /></div>
          <div className="quiz-summary-text">
            <h2>Siap Menguji Pengetahuanmu?</h2>
            <p>Setiap kuis berisi 10 soal dengan nilai maksimal 100 poin.</p>
          </div>
          <div className="quiz-summary-stats">
            <div><strong>{quizzes.length}</strong><span>Kuis tersedia</span></div>
            <div><strong>{totalQuestions}</strong><span>Total soal</span></div>
            <div><strong>{totalAttempts}</strong><span>Percobaanmu</span></div>
          </div>
        </section>

        <section className="quiz-content">
          <div className="quiz-section-heading">
            <div><h2>Daftar Kuis</h2><p>Pilih salah satu nilai etika untuk memulai kuis.</p></div>
            <span>{filtered.length} kuis ditemukan</span>
          </div>
          <div className="quiz-search">
            <Search size={19} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari kuis atau nilai etika..." />
            {search && <button onClick={() => setSearch('')} aria-label="Hapus pencarian">×</button>}
          </div>

          {loading && <div className="quiz-message"><p>Memuat daftar kuis...</p></div>}
          {!loading && error && <div className="quiz-message quiz-error"><h3>Daftar kuis belum dapat dimuat</h3><p>{error}</p></div>}

          {!loading && !error && filtered.length > 0 && (
            <div className="quiz-grid">
              {filtered.map((quiz, index) => {
                const Icon = icons[index % icons.length];
                const stat = attempts[quiz.id];
                const questionCount = counts[quiz.id] || 0;
                return (
                  <article className="quiz-card" key={quiz.id}>
                    <div className="quiz-card-top">
                      <div className={`quiz-card-icon ${colors[index % colors.length]}`}><Icon size={25} /></div>
                      <span className="quiz-number">KUIS {String(index + 1).padStart(2, '0')}</span>
                    </div>
                    <h3>{quiz.title}</h3>
                    <p className="quiz-card-description">{quiz.description || 'Uji pemahamanmu dan terapkan nilai etika dalam kehidupan sehari-hari.'}</p>
                    <div className="quiz-card-meta">
                      <span><BookOpen size={14} />{questionCount} soal</span>
                      <span><Star size={14} />100 poin</span>
                    </div>
                    <div className={`quiz-attempt-info ${!stat ? 'quiz-not-attempted' : ''}`}>
                      {stat ? <><span>{stat.count} kali dikerjakan</span><strong>Nilai terbaik: {stat.best}</strong></> : <span>Belum pernah dikerjakan</span>}
                    </div>
                    {questionCount === 10 ? (
                      <Link className="quiz-card-action" to={`/quiz/${quiz.id}`}><span>Mulai Kuis</span><ArrowRight size={17} /></Link>
                    ) : (
                      <div className="quiz-card-action quiz-disabled"><span>Soal belum lengkap</span></div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {!loading && !error && filtered.length === 0 && (
            <div className="quiz-message">
              <div className="quiz-empty-icon"><Brain size={30} /></div>
              <h3>{quizzes.length ? 'Kuis tidak ditemukan' : 'Belum ada kuis tersedia'}</h3>
              <p>{quizzes.length ? 'Coba gunakan kata kunci pencarian lain.' : 'Kuis akan muncul setelah dipublikasikan.'}</p>
              {search && <button onClick={() => setSearch('')}>Tampilkan Semua Kuis</button>}
            </div>
          )}
        </section>
      </main>

      <footer className="materials-footer">
        <Link to="/" className="materials-footer-brand"><span className="materials-footer-mark"><BookOpen size={23} strokeWidth={2.5} /></span><strong>EtikaKu</strong></Link>
        <p>© 2026 EtikaKu. Kebaikan kecil, dampak besar.</p>
      </footer>
    </div>
  );
}
