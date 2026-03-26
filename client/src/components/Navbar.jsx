import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { FiLogOut, FiUser, FiShield } from 'react-icons/fi';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand" onClick={() => navigate(user?.role === 'admin' ? '/mentor' : '/dashboard')}>
        <div className="navbar-logo">
          <span className="logo-icon">◆</span>
          <span>HOPE</span>
        </div>
        <span className="navbar-subtitle">Placement Portal</span>
      </div>
      <div className="navbar-right">
        <div className="navbar-user">
          {user?.role === 'admin' ? <FiShield /> : <FiUser />}
          <span>{user?.name}</span>
          <span className="role-badge">{user?.role === 'admin' ? 'Mentor' : 'Student'}</span>
        </div>
        <button className="btn-logout" onClick={handleLogout}>
          <FiLogOut />
          <span>Logout</span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
