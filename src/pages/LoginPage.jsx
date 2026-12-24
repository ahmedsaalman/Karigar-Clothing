import { useNavigate, useLocation, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import useForm from '../hooks/useForm';
import FormField from '../components/FormField';
import AuthShell from '../components/AuthShell';

const VALIDATION_RULES = {
  email: {
    required: true,
    requiredMessage: 'Email is required',
    pattern: /^[^\s@]+@[^\s@]+$/,
    patternMessage: 'Please enter a valid email address',
  },
  password: {
    required: true,
    requiredMessage: 'Password is required',
    minLength: 6,
    minLengthMessage: 'Password must be at least 6 characters',
  },
};

const INITIAL_VALUES = {
  email: '',
  password: '',
};

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();

  const from = location.state?.from?.pathname || '/';

  const {
    values,
    errors,
    touched,
    isSubmitting,
    handleChange,
    handleBlur,
    handleSubmit,
  } = useForm(INITIAL_VALUES, VALIDATION_RULES);

  const onSubmit = async (formValues) => {
    try {
      const user = await login(formValues.email, formValues.password);
      if (user.role === 'admin' && from === '/') {
        navigate('/admin', { replace: true });
        return;
      }
      // Send them back to the page they tried to visit when they were redirected to the login page. Use { replace: true } so we don't create another entry in the history stack for the login page.
      navigate(from, { replace: true });
    } catch (error) {
      // Error is handled by context toast
      console.error('Login failed', error);
    }
  };

  if (isAuthenticated) return <Navigate to={from} replace />;

  return (
    <AuthShell title="Log in" intro="Follow your orders and use discount codes.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="fields">
          <FormField label="Email" name="email" type="email" value={values.email} onChange={handleChange} onBlur={handleBlur} error={errors.email} touched={touched.email} placeholder="you@example.com" autoComplete="email" required />
          <FormField label="Password" name="password" type="password" value={values.password} onChange={handleChange} onBlur={handleBlur} error={errors.password} touched={touched.password} autoComplete="current-password" required />
        </div>
        <button type="submit" disabled={isSubmitting} className="btn btn--block">
          {isSubmitting ? 'Logging in' : 'Log in'}
        </button>
      </form>
      <p className="auth__swap">New here? <Link to="/signup" state={location.state} className="link link--inline">Create an account</Link></p>
    </AuthShell>
  );
}

export default LoginPage;
