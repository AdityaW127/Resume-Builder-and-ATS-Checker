import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../core/auth/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <NavLink to="/resume" className="nav-brand">ResumeATS</NavLink>
          <NavLink to="/resume" className="nav-link">Resumes</NavLink>
          <NavLink to="/ats" className="nav-link">ATS checker</NavLink>
          <span className="nav-spacer" />
          <span className="muted small">{user?.email}</span>
          <button className="btn btn-sm" onClick={() => { logout(); navigate('/login'); }}>Sign out</button>
        </div>
      </nav>
      <main className="container"><Outlet /></main>
    </>
  );
}
