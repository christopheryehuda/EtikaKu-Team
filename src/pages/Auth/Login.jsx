import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, BookOpen } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import './auth.css';

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showResend, setShowResend] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setShowResend(false);
    setResendMessage('');

    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (loginError) {
        setError(loginError.message);
        if (/email not confirmed/i.test(loginError.message)) {
          setShowResend(true);
        }
        return;
      }

      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Login gagal. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    setLoading(true);
    setError('');
    setResendMessage('');

    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (resendError) {
        setError(resendError.message);
        return;
      }

      setResendMessage('Email konfirmasi berhasil diminta ulang. Periksa Inbox dan folder Spam kamu.');
    } catch (err) {
      setError(err.message || 'Gagal mengirim ulang email konfirmasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');

    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (oauthError) {
        setError(oauthError.message);
        setLoading(false);
      }
    } catch (err) {
      setError(err.message || 'Login Google gagal. Silakan coba lagi.');
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-logo">
          <span className="auth-logo-icon">
            <BookOpen size={25} />
          </span>
          <span>Etika<span>Ku</span></span>
        </Link>

        <div className="auth-heading">
          <h1>Selamat Datang Kembali!</h1>
          <p>Masuk dan lanjutkan perjalanan baikmu bersama EtikaKu.</p>
        </div>

        <form onSubmit={handleLogin} className="auth-form">
          <div className="auth-input-group">
            <label>Email</label>
            <div className="auth-input-wrapper">
              <Mail size={19} />
              <input
                type="email"
                placeholder="Masukkan email kamu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="auth-input-group">
            <label>Kata Sandi</label>
            <div className="auth-input-wrapper">
              <Lock size={19} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />

              <button
                type="button"
                className="auth-eye-button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <div className="auth-forgot-wrapper">
            <Link to="/forgot-password">Lupa kata sandi?</Link>
          </div>

          {error && <div className="auth-error" role="alert">{error}</div>}
          {resendMessage && <div className="auth-success" role="status">{resendMessage}</div>}

          {showResend && (
            <button
              type="button"
              className="auth-google"
              onClick={handleResendConfirmation}
              disabled={loading || !email.trim()}
            >
              Kirim Ulang Email Konfirmasi
            </button>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <div className="auth-divider">
          <span></span>
          <p>atau</p>
          <span></span>
        </div>

        <button
          type="button"
          className="auth-google"
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.7c3.9-3.6 6-8.8 6-14.9Z" />
            <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.7-5a12.2 12.2 0 0 1-6.8 1.9c-5.2 0-9.6-3.5-11.2-8.2H5.9v5.1A20 20 0 0 0 24 44Z" />
            <path fill="#FBBC05" d="M12.8 27.9a12 12 0 0 1 0-7.8V15H5.9a20 20 0 0 0 0 18l6.9-5.1Z" />
            <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.9 29.5 4 24 4A20 20 0 0 0 5.9 15l6.9 5.1c1.6-4.7 6-8.2 11.2-8.2Z" />
          </svg>
          Masuk dengan Google
        </button>

        <p className="auth-switch">
          Belum punya akun?
          <Link to="/register"> Daftar sekarang</Link>
        </p>

        <Link to="/" className="auth-back-home">
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}

export default Login;
