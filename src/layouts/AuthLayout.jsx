
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';

function AuthLayout({ children }) {
  return (
    <div className="auth-layout">

      <header className="auth-header">
        <Link to="/" className="navbar-logo">
          <span className="logo-icon">
            <BookOpen size={20} />
          </span>
          <span>Etika<span className="logo-highlight">Ku</span></span>
        </Link>
      </header>

      <main className="auth-main">
        {children}
      </main>

      <footer className="auth-footer">
        © 2026 EtikaKu. Mulai dari hal kecil, dampak besar.
      </footer>

    </div>
  );
}

export default AuthLayout;
