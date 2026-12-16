import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Trophy, CheckCircle2, XCircle, ArrowRight,
  RefreshCw, Clock3, Sparkles, RotateCcw, BookOpenCheck,
  Gamepad2, Star, BookOpen
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import EtikaNavbar from '../../components/layout/EtikaNavbar';
import './quiz.css';
import './quiz-result-layout.css';

export default function QuizResult() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [quizTitle, setQuizTitle] = useState('Kuis EtikaKu');
  const [reviewItems, setReviewItems] = useState([]);
  const [userName, setUserName] = useState('Pengguna');
  const [totalPoints, setTotalPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadResult() {
      setLoading(true);
      setError('');

      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData?.user) {
        navigate('/login', { replace: true });
        return;
      }

      const user = authData.user;
      const displayName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'Pengguna';

      if (active) setUserName(displayName.split(' ')[0]);

      const { data: attemptData, error: attemptError } = await supabase
        .from('quiz_attempts')
        .select('id, quiz_id, total_questions, correct_count, score, completed_at')
        .eq('id', attemptId)
        .single();

      if (!active) return;
      if (attemptError || !attemptData) {
        setError(attemptError?.message || 'Riwayat pengerjaan tidak ditemukan.');
        setLoading(false);
        return;
      }

      const [quizResult, answerResult, pointsResult] = await Promise.all([
        supabase.from('quizzes').select('title').eq('id', attemptData.quiz_id).single(),
        supabase.from('quiz_attempt_answers')
          .select('question_id, selected_answers, is_correct')
          .eq('attempt_id', attemptId),
        supabase.from('user_point_transactions')
          .select('points')
          .eq('user_id', user.id)
      ]);

      if (!active) return;
      if (answerResult.error) {
        setError(answerResult.error.message);
        setLoading(false);
        return;
      }

      if (!pointsResult.error) {
        setTotalPoints((pointsResult.data || []).reduce(
          (sum, row) => sum + Number(row.points || 0), 0
        ));
      }

      const questionIds = (answerResult.data || []).map((item) => item.question_id);
      let questionRows = [];

      if (questionIds.length) {
        const { data, error: questionError } = await supabase
          .from('quiz_questions')
          .select('id, question, options, explanation, display_order')
          .in('id', questionIds)
          .order('display_order', { ascending: true });

        if (!active) return;
        if (questionError) {
          setError(questionError.message);
          setLoading(false);
          return;
        }
        questionRows = data || [];
      }

      const answerMap = new Map((answerResult.data || []).map((item) => [item.question_id, item]));
      const review = questionRows.map((question) => {
        const savedAnswer = answerMap.get(question.id);
        const selectedValues = savedAnswer?.selected_answers || [];
        const options = Array.isArray(question.options) ? question.options : [];
        const selectedLabels = selectedValues.map((value) => {
          const option = options.find((item) => item.value === value);
          return option?.label || value;
        });

        return {
          ...question,
          isCorrect: Boolean(savedAnswer?.is_correct),
          selectedLabels
        };
      });

      setAttempt(attemptData);
      setQuizTitle(quizResult.data?.title || 'Kuis EtikaKu');
      setReviewItems(review);
      setLoading(false);
    }

    loadResult();
    return () => { active = false; };
  }, [attemptId, navigate]);

  async function logout() {
    await supabase.auth.signOut();
    navigate('/login', { replace: true });
  }

  if (loading) {
    return (
      <div className="quiz-result-page">
        <EtikaNavbar userName={userName} totalPoints={totalPoints} isAuthenticated />
        <div className="quiz-play-loading"><RefreshCw className="quiz-spin" size={22} /> Memuat hasil kuis...</div>
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className="quiz-result-page">
        <EtikaNavbar userName={userName} totalPoints={totalPoints} onLogout={logout} isAuthenticated />
        <main className="quiz-result-main">
          <section className="quiz-result-card">
            <h1>Hasil kuis tidak dapat dimuat</h1>
            <p>{error || 'Riwayat pengerjaan tidak ditemukan.'}</p>
            <Link to="/quiz" className="quiz-result-button">Kembali ke Daftar Kuis</Link>
          </section>
        </main>
      </div>
    );
  }

  const score = Number(attempt.score) || 0;
  const correctCount = Number(attempt.correct_count) || 0;
  const totalQuestions = Number(attempt.total_questions) || 10;
  const wrongCount = totalQuestions - correctCount;
  const earnedPoints = score;
  const hasBadge = score >= 80;
  const message = score >= 80
    ? 'Hebat! Pemahamanmu sudah baik.'
    : score >= 60
      ? 'Bagus! Terus tingkatkan pemahamanmu.'
      : 'Tetap semangat! Kamu bisa belajar dan mencoba lagi.';

  const completedDate = attempt.completed_at
    ? new Date(attempt.completed_at).toLocaleString('id-ID', {
        dateStyle: 'long',
        timeStyle: 'short'
      })
    : '';

  return (
    <div className="quiz-result-page quiz-result-design">
      <EtikaNavbar
        userName={userName}
        totalPoints={totalPoints}
        onLogout={logout}
        isAuthenticated
      />

      <main className="quiz-result-layout">
        <section className="quiz-result-intro">
          <span className="quiz-eyebrow">KUIS SELESAI</span>
          <h1>Langkah baikmu layak dirayakan!</h1>
          <p>Kamu semakin siap mengambil keputusan yang lebih bijak.</p>
        </section>

        <div className="quiz-result-columns">
          <section className="quiz-result-score-card">
            <div className="quiz-result-trophy"><Trophy size={54} fill="currentColor" /></div>
            <span className="quiz-result-score-label">SKOR AKHIRMU</span>
            <div className="quiz-result-big-score">
              <strong>{score}</strong><span>/ 100</span>
            </div>
            <p>{message}</p>
            <div className="quiz-result-points-pill">
              <Star size={17} fill="currentColor" /> +{earnedPoints} poin
            </div>
            <span className="quiz-result-total-points">Poin dari kuis ini</span>
            {completedDate && <span className="quiz-result-completed-date"><Clock3 size={12} />{completedDate}</span>}
          </section>

          <div className="quiz-result-right">
            <section className="quiz-result-learning-card">
              <h2>Pilihanmu, pembelajaranmu</h2>
              <div className="quiz-result-counts">
                <div className="quiz-result-count correct">
                  <strong>{correctCount}</strong>
                  <span>Jawaban benar</span>
                </div>
                <div className="quiz-result-count incorrect">
                  <strong>{wrongCount}</strong>
                  <span>Perlu dipelajari lagi</span>
                </div>
              </div>
              <div className="quiz-result-question-map">
                {reviewItems.map((item, index) => (
                  <a
                    key={item.id}
                    href={`#review-question-${item.id}`}
                    className={item.isCorrect ? 'is-correct' : 'is-incorrect'}
                    aria-label={`Lihat pembahasan soal ${index + 1}`}
                  >
                    {index + 1}
                  </a>
                ))}
                {reviewItems.length === 0 && Array.from({ length: totalQuestions }, (_, index) => (
                  <span key={index} className="is-unavailable">{index + 1}</span>
                ))}
              </div>
              <p className="quiz-result-learning-note">
                {wrongCount > 0
                  ? `Soal ${reviewItems.filter((item) => !item.isCorrect).map((item) => item.display_order).join(' dan ')} bisa kamu pelajari lagi di pembahasan.`
                  : 'Hebat! Semua jawabanmu benar. Terus pertahankan kebiasaan baik ini.'}
              </p>
            </section>

            {hasBadge && (
              <section className="quiz-result-badge-card">
                <div className="quiz-result-badge-icon"><Sparkles size={34} fill="currentColor" /></div>
                <div>
                  <span>LENCANA BARU TERBUKA</span>
                  <h2>Sahabat Etika</h2>
                  <p>Raih nilai minimal 80 dalam kuis etika.</p>
                </div>
              </section>
            )}
          </div>
        </div>

        <div className="quiz-result-main-actions">
          <Link to={`/quiz/${attempt.quiz_id}`} className="quiz-result-outline-button">
            <RotateCcw size={15} />Ulangi Kuis
          </Link>
          <a href="#quiz-answer-review" className="quiz-result-outline-button">
            <BookOpenCheck size={15} />Lihat Pembahasan
          </a>
          <Link to="/materials" className="quiz-result-orange-button">
            Lanjut Materi Lain<ArrowRight size={16} />
          </Link>
        </div>

        <section className="quiz-result-simulation-banner">
          <div>
            <h2>Dari memahami ke mengambil tindakan.</h2>
            <p>Coba simulasi kasus dan lihat dampak dari setiap pilihanmu.</p>
          </div>
          <Link to="/simulations" className="quiz-result-orange-button">
            <Gamepad2 size={16} />Coba Simulasi
          </Link>
        </section>

        <section className="quiz-review-section quiz-review-section-result" id="quiz-answer-review">
          <div className="quiz-review-heading">
            <div>
              <h2>Pembahasan Jawaban</h2>
              <p>Pelajari kembali jawaban dan penjelasan setiap soal.</p>
            </div>
            <span>{reviewItems.length} soal</span>
          </div>
          <div className="quiz-review-list">
            {reviewItems.map((item, index) => (
              <article className="quiz-review-card" id={`review-question-${item.id}`} key={item.id}>
                <div className="quiz-review-top">
                  <span>SOAL {index + 1}</span>
                  <span className={item.isCorrect ? 'quiz-review-correct' : 'quiz-review-incorrect'}>
                    {item.isCorrect ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                    {item.isCorrect ? 'Benar' : 'Belum tepat'}
                  </span>
                </div>
                <h3>{item.question}</h3>
                <div className="quiz-review-answer">
                  <strong>Jawabanmu:</strong>
                  <p>{item.selectedLabels.length ? item.selectedLabels.join('; ') : 'Tidak ada jawaban'}</p>
                </div>
                <div className="quiz-review-explanation">
                  <strong>Penjelasan</strong>
                  <p>{item.explanation}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="materials-footer">
        <Link to="/dashboard" className="materials-footer-brand">
          <span className="materials-footer-mark"><BookOpen size={23} /></span>
          <strong>EtikaKu</strong>
        </Link>
        <p>© 2026 EtikaKu. Kebaikan kecil, dampak besar.</p>
      </footer>
    </div>
  );
}
