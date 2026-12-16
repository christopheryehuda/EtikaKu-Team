import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import './auth.css';

function AuthCallback() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('Sedang memverifikasi akun kamu...');

  useEffect(() => {
    let active = true;
    let timeoutId;

    const params = new URLSearchParams(window.location.search);
    const errorCode = params.get('error_code');
    const errorDescription = params.get('error_description');
    const errorName = params.get('error');

    // Supabase mengirim error melalui query string jika tautan tidak berlaku.
    if (errorCode || errorName) {
      const expired = errorCode === 'otp_expired';
      setStatus('error');
      setMessage(
        expired
          ? 'Tautan konfirmasi sudah kedaluwarsa atau pernah digunakan. Silakan masuk, lalu minta email konfirmasi baru jika akun belum terverifikasi.'
          : (errorDescription
              ? errorDescription.replace(/\+/g, ' ')
              : 'Tautan autentikasi tidak dapat digunakan. Silakan coba lagi.')
      );
      return () => {
        active = false;
      };
    }

    const goToDashboard = () => {
      if (!active) return;
      setStatus('success');
      setMessage('Verifikasi berhasil! Mengarahkan kamu ke Dashboard...');
      navigate('/dashboard', { replace: true });
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (
        session &&
        (event === 'SIGNED_IN' ||
          event === 'TOKEN_REFRESHED' ||
          event === 'INITIAL_SESSION')
      ) {
        goToDashboard();
      }
    });

    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setStatus('error');
        setMessage(`Verifikasi tidak dapat diselesaikan: ${error.message}`);
        return;
      }

      if (data.session) {
        goToDashboard();
        return;
      }

      // Beri waktu kepada Supabase client untuk menukar code dari URL menjadi session.
      timeoutId = window.setTimeout(async () => {
        if (!active) return;

        const { data: latestData, error: latestError } =
          await supabase.auth.getSession();

        if (!active) return;

        if (latestData?.session) {
          goToDashboard();
        } else {
          setStatus('error');
          setMessage(
            latestError
              ? `Verifikasi gagal: ${latestError.message}`
              : 'Kami belum menerima sesi login dari tautan tersebut. Jika tautan sudah pernah digunakan, coba masuk ke akun kamu. Jika belum terverifikasi, minta email konfirmasi baru.'
          );
        }
      }, 5000);
    };

    checkSession();

    return () => {
      active = false;
      if (timeoutId) window.clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, [navigate]);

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
          {status === 'success' ? (
            <CheckCircle2 size={42} color="#20a995" />
          ) : status === 'error' ? (
            <AlertCircle size={42} color="#d65b55" />
          ) : null}

          <h1>
            {status === 'loading'
              ? 'Memverifikasi Email'
              : status === 'success'
                ? 'Verifikasi Berhasil'
                : 'Verifikasi Belum Berhasil'}
          </h1>
          <p>{message}</p>
        </div>

        {status === 'error' && (
          <>
            <Link to="/login" className="auth-submit" style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
            }}>
              Kembali ke Login
            </Link>
            <p className="auth-switch">
              Belum punya akun? <Link to="/register">Daftar sekarang</Link>
            </p>
          </>
        )}

        {status === 'loading' && (
          <p className="auth-back-home">Mohon tunggu sebentar.</p>
        )}

        <Link to="/" className="auth-back-home">
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}

export default AuthCallback;
