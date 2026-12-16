import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
   ArrowLeft, ArrowRight, Check, Clock3, XCircle,
   CheckCircle2, BookOpen
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import EtikaNavbar from '../../components/layout/EtikaNavbar';
import './quiz.css';

function QuizPlay() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [userName, setUserName] = useState('Pengguna');
  const [totalPoints, setTotalPoints] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [checkedAnswers, setCheckedAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const timeoutSubmittedRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function loadQuiz() {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError || !authData?.user) {
        navigate('/login', { replace: true });
        return;
      }

      const user = authData.user;
      const name = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Pengguna';
      if (active) setUserName(name.split(' ')[0]);

      const [quizResult, questionResult, pointsResult] = await Promise.all([
        supabase
          .from('quizzes')
          .select('id, title, description')
          .eq('id', quizId)
          .eq('is_published', true)
          .single(),
        supabase
          .from('quiz_questions')
          .select('id, question, question_type, options, explanation, display_order')
          .eq('quiz_id', quizId)
          .eq('is_published', true)
          .order('display_order', { ascending: true }),
        supabase
          .from('user_point_transactions')
          .select('points')
          .eq('user_id', user.id)
      ]);

      if (!active) return;

      if (pointsResult.error) {
        console.error('Gagal mengambil total poin:', pointsResult.error);
        setTotalPoints(0);
      } else {
        setTotalPoints((pointsResult.data || []).reduce(
          (sum, row) => sum + Number(row.points || 0), 0
        ));
      }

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

      if ((questionResult.data || []).length !== 10) {
        setError('Kuis ini belum memiliki tepat 10 soal yang dipublikasikan.');
        setLoading(false);
        return;
      }

      setQuiz(quizResult.data);
      setQuestions(questionResult.data || []);
      setLoading(false);
    }

    loadQuiz();
    return () => { active = false; };
  }, [quizId, navigate]);

  useEffect(() => {
    if (loading || submitting || secondsLeft <= 0 || questions.length !== 10) return undefined;

    const timer = window.setInterval(() => {
      setSecondsLeft((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [loading, submitting, secondsLeft, questions.length]);

  const currentQuestion = questions[currentIndex];
  const selected = currentQuestion ? (answers[currentQuestion.id] || []) : [];
  const currentCheck = currentQuestion ? checkedAnswers[currentQuestion.id] : null;
  const allChecked = questions.length === 10 && questions.every((question) => Boolean(checkedAnswers[question.id]));
  const formattedTime = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`;

  const questionOptions = useMemo(() => {
    if (!currentQuestion || !Array.isArray(currentQuestion.options)) return [];
    return currentQuestion.options;
  }, [currentQuestion]);

  function chooseOption(value) {
    if (!currentQuestion || currentCheck || checking || secondsLeft <= 0) return;

    setAnswers((previous) => {
      const existing = previous[currentQuestion.id] || [];

      if (currentQuestion.question_type === 'multi_select') {
        const next = existing.includes(value)
          ? existing.filter((item) => item !== value)
          : [...existing, value];

        return { ...previous, [currentQuestion.id]: next };
      }

      return { ...previous, [currentQuestion.id]: [value] };
    });
  }

  async function checkCurrentAnswer() {
    if (!currentQuestion || !selected.length || currentCheck || checking || secondsLeft <= 0) return;

    setChecking(true);
    setError('');

    const { data, error: checkError } = await supabase.rpc('check_quiz_answer', {
      p_quiz_id: quizId,
      p_question_id: currentQuestion.id,
      p_selected_answers: selected
    });

    if (checkError) {
      setError(checkError.message);
      setChecking(false);
      return;
    }

    setCheckedAnswers((previous) => ({
      ...previous,
      [currentQuestion.id]: data
    }));
    setChecking(false);
  }

  async function submitQuiz(isTimeout = false) {
    if ((!isTimeout && !allChecked) || submitting) return;

    setSubmitting(true);
    setError('');

    const payload = questions.map((question) => ({
      question_id: question.id,
      answers: answers[question.id] || []
    }));

    const { data, error: submitError } = await supabase.rpc('submit_quiz_attempt', {
      p_quiz_id: quizId,
      p_answers: payload
    });

    if (submitError) {
      setError(submitError.message);
      setSubmitting(false);
      return;
    }

    // Halaman hasil mengambil data langsung dari Supabase berdasarkan attempt_id.
    // Gunakan navigasi browser biasa agar React Router tidak mencoba menyimpan
    // objek event non-serializable ke history.state.
    window.location.assign(`/quiz/hasil/${data.attempt_id}`);
  }

  useEffect(() => {
    if (loading || secondsLeft > 0 || submitting || timeoutSubmittedRef.current) return;

    timeoutSubmittedRef.current = true;
    submitQuiz(true);
  }, [loading, secondsLeft, submitting]);

  async function logout() {
    await supabase.auth.signOut();
    navigate('/login', { replace: true });
  }

  if (loading) {
    return (
      <div className="quiz-play-page">
        <EtikaNavbar userName={userName} totalPoints={totalPoints ?? 0} isAuthenticated />
        <div className="quiz-play-loading">Memuat soal kuis...</div>
      </div>
    );
  }

  if (error && !quiz) {
    return (
      <div className="quiz-play-page">
        <EtikaNavbar userName={userName} totalPoints={totalPoints ?? 0} onLogout={logout} isAuthenticated />
        <div className="quiz-play-loading">
          <h2>Kuis tidak dapat dibuka</h2>
          <p>{error}</p>
          <Link to="/quiz">Kembali ke daftar kuis</Link>
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const isLastQuestion = currentIndex === questions.length - 1;

  return (
    <div className="quiz-play-page">
      <EtikaNavbar
        userName={userName}
        totalPoints={totalPoints ?? 0}
        onLogout={logout}
        isAuthenticated
      />

      <main className="quiz-play-main">
        <div className="quiz-play-heading">
          <div>
            <span className="quiz-eyebrow">UJI PEMAHAMANMU</span>
            <h1>Pilihan bijak dimulai dari sini.</h1>
          </div>
          <Link to="/quiz" className="quiz-exit-link">Keluar dari kuis ×</Link>
        </div>

        <section className="quiz-question-panel">
          <div className="quiz-question-top">
            <strong>Soal {currentIndex + 1} dari {questions.length}</strong>
            <span className={`quiz-timer ${secondsLeft <= 60 ? 'quiz-timer-warning' : ''}`}>
              <Clock3 size={13} />{formattedTime}
            </span>
          </div>

          <div className="quiz-progress-track">
            <span style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }} />
          </div>

          <span className="quiz-question-category">
            {quiz?.title?.replace(/^Kuis\s+/i, '') || 'NILAI ETIKA'}
          </span>
          <h2 className="quiz-question-text">{currentQuestion.question}</h2>

          {currentQuestion.question_type === 'multi_select' && (
            <p className="quiz-question-instruction">Pilih semua jawaban yang tepat.</p>
          )}
          {currentQuestion.question_type === 'true_false' && (
            <p className="quiz-question-instruction">Pilih Benar atau Salah.</p>
          )}

          <div className="quiz-options-list">
            {questionOptions.map((option) => {
              const isSelected = selected.includes(option.value);
              return (
                <button
                  type="button"
                  key={option.value}
                  className={`quiz-option ${isSelected ? 'selected' : ''} ${currentCheck && isSelected ? (currentCheck.is_correct ? 'answer-correct' : 'answer-incorrect') : ''}`}
                  onClick={() => chooseOption(option.value)}
                  disabled={Boolean(currentCheck) || checking || secondsLeft <= 0}
                  aria-pressed={isSelected}
                >
                  <span className="quiz-option-letter">
                    {currentCheck && isSelected
                      ? (currentCheck.is_correct ? <Check size={17} /> : <XCircle size={17} />)
                      : isSelected ? <Check size={17} /> : option.value}
                  </span>
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>

          {currentCheck && (
            <div className={`quiz-feedback ${currentCheck.is_correct ? 'correct' : 'incorrect'}`}>
              <div className="quiz-feedback-heading">
                {currentCheck.is_correct ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                <strong>{currentCheck.is_correct ? 'Tepat! Jawabanmu benar.' : 'Belum tepat. Tetap semangat belajar!'}</strong>
              </div>
              <p>{currentCheck.explanation}</p>
            </div>
          )}

          {secondsLeft <= 0 && (
            <div className="quiz-submit-error">
              Waktu pengerjaan sudah habis. Jawaban yang sudah dipilih sedang dikirim; soal yang kosong akan dihitung salah.
            </div>
          )}
          {error && <div className="quiz-submit-error">{error}</div>}

          <div className="quiz-question-footer">
            <span>
              {currentCheck
                ? `${Object.keys(checkedAnswers).length} dari 10 soal sudah diperiksa.`
                : 'Pilih jawaban yang menurutmu paling tepat.'}
            </span>

            <div className="quiz-question-actions">
              {currentIndex > 0 && (
                <button className="quiz-back-button" onClick={() => setCurrentIndex((value) => value - 1)}>
                  <ArrowLeft size={16} />Sebelumnya
                </button>
              )}

              {secondsLeft <= 0 ? (
                <button className="quiz-next-button" disabled={submitting} onClick={() => submitQuiz(true)}>
                  {submitting ? 'Mengirim jawaban...' : 'Kirim Jawaban'}<ArrowRight size={16} />
                </button>
              ) : !currentCheck ? (
                <button className="quiz-next-button" disabled={!selected.length || checking} onClick={checkCurrentAnswer}>
                  {checking ? 'Memeriksa...' : 'Periksa Jawaban'}<ArrowRight size={16} />
                </button>
              ) : isLastQuestion ? (
                <button className="quiz-next-button" disabled={!allChecked || submitting} onClick={() => submitQuiz(false)}>
                  {submitting ? 'Menyimpan hasil...' : 'Lihat Hasil Kuis'}<ArrowRight size={16} />
                </button>
              ) : (
                <button className="quiz-next-button" onClick={() => setCurrentIndex((value) => value + 1)}>
                  Soal Berikutnya<ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>
        </section>

        <p className="quiz-play-note">Tidak perlu sempurna. Setiap jawaban adalah kesempatan untuk belajar.</p>
      </main>

      <footer className="materials-footer">
        <Link to="/dashboard" className="materials-footer-brand">
          <span className="materials-footer-mark"><BookOpen size={23} strokeWidth={2.5} /></span>
          <strong>EtikaKu</strong>
        </Link>
        <p>© 2026 EtikaKu. Kebaikan kecil, dampak besar.</p>
      </footer>
    </div>
  );
}

export default QuizPlay;
