import { useState } from 'react';
import { useNavigate, useLocation, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import useForm from '../hooks/useForm';
import FormField from '../components/FormField';
import AuthShell from '../components/AuthShell';

const VALIDATION_RULES = {
  name: {
    required: true,
    requiredMessage: 'Name is required',
    minLength: 2,
    minLengthMessage: 'Name must be at least 2 characters',
  },
  email: {
    required: true,
    requiredMessage: 'Email is required',
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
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
  name: '',
  email: '',
  password: '',
};

function SignUpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { register, isAuthenticated } = useAuth();

  const from = location.state?.from?.pathname || '/';

  const [showAdminField, setShowAdminField] = useState(false);
  const [roleSecret, setRoleSecret] = useState('');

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
      await register(formValues.name, formValues.email, formValues.password, roleSecret);
      navigate(from, { replace: true });
    } catch (error) {
      console.error('Registration failed', error);
    }
  };

  if (isAuthenticated) return <Navigate to={from} replace />;

  return (
    <AuthShell title="Create an account" intro="Follow your orders and use discount codes. It takes a minute.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="fields">
          <FormField label="Full name" name="name" value={values.name} onChange={handleChange} onBlur={handleBlur} error={errors.name} touched={touched.name} autoComplete="name" required />
          <FormField label="Email" name="email" type="email" value={values.email} onChange={handleChange} onBlur={handleBlur} error={errors.email} touched={touched.email} placeholder="you@example.com" autoComplete="email" required />
          <FormField label="Password" name="password" type="password" value={values.password} onChange={handleChange} onBlur={handleBlur} error={errors.password} touched={touched.password} hint="At least 6 characters" autoComplete="new-password" required />
          {showAdminField && (
            <FormField label="Admin key" name="roleSecret" value={roleSecret} onChange={e => setRoleSecret(e.target.value)} hint="Only for staff accounts" autoComplete="off" required />
          )}
        </div>
        <button type="submit" disabled={isSubmitting} className="btn btn--block">
          {isSubmitting ? 'Creating account' : 'Create account'}
        </button>
      </form>
      <p className="auth__swap">Already have an account? <Link to="/login" state={location.state} className="link link--inline">Log in</Link></p>
      <button type="button" className="link" onClick={() => setShowAdminField(!showAdminField)} aria-expanded={showAdminField}>
        {showAdminField ? 'Hide the admin key field' : 'I have an admin key'}
      </button>
    </AuthShell>
  );
}

export default SignUpPage;
