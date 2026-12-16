import { Link, NavLink } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import './layout.css';

function Navbar() {
  const menuItems = [
    { name: 'Beranda', path: '/' },
    { name: 'Materi', path: '/materials' },
    { name: 'Kuis', path: '/quiz' },
    { name: 'Simulasi', path: '/simulations' },
    { name: 'Tantangan Harian', path: '/daily-challenges' },
    { name: 'Leaderboard', path: '/leaderboard' },
  ];

  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <span className="logo-icon">
            <BookOpen size={20} />
          </span>
          <span>
            Etika<span className="logo-highlight">Ku</span>
          </span>
        </Link>

        <nav className="navbar-menu">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `navbar-link ${isActive ? 'active' : ''}`
              }
            >
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="navbar-actions">
          <Link to="/login" className="navbar-login">
            Masuk
          </Link>
          <Link to="/register" className="navbar-register">
            Daftar
          </Link>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
