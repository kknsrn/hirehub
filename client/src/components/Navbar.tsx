import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/store';
import { logout } from '../features/auth/authSlice';
import { api } from '../app/api';

export default function Navbar() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  return (
    <header className="navbar">
      <div className="inner">
        <Link to="/" className="brand">💼 HireHub</Link>
        <NavLink to="/" end className="navlink">Find jobs</NavLink>
        <div className="spacer" />
        {user ? (
          <>
            <NavLink to="/dashboard" className="navlink">
              {user.role === 'employer' ? 'Employer dashboard' : 'My applications'}
            </NavLink>
            {user.role === 'employer' && <NavLink to="/jobs/new" className="btn sm primary">Post a job</NavLink>}
            <span className="muted hide-sm">Hi, {user.name.split(' ')[0]}</span>
            <button
              className="btn sm"
              onClick={() => {
                dispatch(logout());
                dispatch(api.util.resetApiState());
                navigate('/');
              }}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className="navlink">Login</NavLink>
            <NavLink to="/register" className="btn sm primary">Sign up</NavLink>
          </>
        )}
      </div>
    </header>
  );
}
