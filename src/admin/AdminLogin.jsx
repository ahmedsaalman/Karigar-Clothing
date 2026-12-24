import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Logo from '../components/Logo';
import LogoLoader from '../components/LogoLoader';
import { useAuth } from '../context/AuthContext';
import { Field } from './ui';
import './admin.css';

export default function AdminLogin() {
  const { user, isLoading, login, logout } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isLoading) return <div className="adm adm-login"><LogoLoader /></div>;
  if (user?.role === 'admin') return <Navigate to={location.state?.from || '/admin'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const signedIn = await login(email, password);
      if (signedIn.role !== 'admin') {
        await logout();
        setError('This account does not have admin access.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm adm-login">
      <form className="adm-login__card" onSubmit={submit}>
        <Logo variant="full" title="Libas Studio" className="adm-login__logo" circles />
        <h1>Store admin</h1>
        {error && <p className="adm-alert" role="alert">{error}</p>}
        <Field label="Email">
          <input type="text" name="email" inputMode="email" autoComplete="username" autoCapitalize="none" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <input type={show ? 'text' : 'password'} name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <label className="adm-check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password</label>
        <button className="btn btn--sm" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/">Back to the shop</Link>
      </form>
    </div>
  );
}
