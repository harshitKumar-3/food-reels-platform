import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import '../../styles/auth-shared.css';
import API from '../../utils/api';
import { getAccountConfig } from '../../utils/authReset';

const EyeIcon = ({ visible }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {visible ? (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </>
    ) : (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </>
    )}
  </svg>
);

const ResetPassword = () => {
  const { accountType, token } = useParams();
  const accountConfig = getAccountConfig(accountType);
  const cleanToken = typeof token === 'string' ? token.trim() : '';
  const hasValidTokenParam = /^[a-f0-9]{64}$/i.test(cleanToken);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  if (!accountConfig || !hasValidTokenParam) {
    const fallbackForgotPath = accountConfig
      ? `/forgot-password?type=${accountConfig.type}`
      : '/forgot-password?type=user';
    const fallbackLoginPath = accountConfig ? accountConfig.loginPath : '/user/login';
    const fallbackLoginLabel = accountConfig ? `${accountConfig.label} Login` : 'Login';

    return (
      <div className="auth-page-wrapper">
        <div className="auth-card" role="region" aria-labelledby="reset-password-title">
          <header>
            <h1 id="reset-password-title" className="auth-title">
              Reset Your Password
            </h1>
            <p className="auth-subtitle">
              This password reset link is invalid or incomplete.
            </p>
          </header>

          <div className="auth-alert auth-alert--error" role="alert">
            Please request a new password reset link to continue.
          </div>

          <Link className="auth-submit" to={fallbackForgotPath}>
            Request New Reset Link
          </Link>

          <div className="auth-alt-action">
            <Link to={fallbackLoginPath}>← Back to {fallbackLoginLabel}</Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || successMessage) return;

    setErrors({});
    setServerError('');

    const trimmedPassword = password.trim();
    const trimmedConfirm = confirmPassword.trim();
    const newErrors = {};

    if (!trimmedPassword) {
      newErrors.password = 'New password is required';
    } else if (trimmedPassword.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (!trimmedConfirm) {
      newErrors.confirmPassword = 'Confirm password is required';
    } else if (trimmedPassword && trimmedConfirm !== trimmedPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await API.post(accountConfig.resetEndpoint(cleanToken), {
        password: trimmedPassword,
        confirmPassword: trimmedConfirm,
      });
      setSuccessMessage(
        response.data?.message ||
          'Password reset successful. You can now sign in with your new password.'
      );
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        'Unable to reset password. The link may be invalid or expired.';
      setServerError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card" role="region" aria-labelledby="reset-password-title">
        <header>
          <span className="auth-role-badge">{accountConfig.label} Account</span>
          <h1 id="reset-password-title" className="auth-title">
            Reset Your Password
          </h1>
          <p className="auth-subtitle">
            {successMessage
              ? 'Your password has been updated.'
              : 'Enter a new password (at least 6 characters) for your account.'}
          </p>
        </header>

        {serverError && (
          <div className="auth-alert auth-alert--error" role="alert">
            {serverError}
          </div>
        )}

        {successMessage ? (
          <>
            <div className="auth-alert auth-alert--success" role="status">
              {successMessage}
            </div>
            <Link className="auth-submit" to={accountConfig.loginPath}>
              Return to {accountConfig.label} Login
            </Link>
          </>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field-group">
              <label htmlFor="new-password">New Password</label>
              <div className="auth-password-wrap">
                <input
                  id="new-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) {
                      setErrors((prev) => ({ ...prev, password: '' }));
                    }
                  }}
                  disabled={loading}
                  style={errors.password ? { border: '1px solid #f43f5e' } : undefined}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide new password' : 'Show new password'}
                  aria-pressed={showPassword}
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>
              {errors.password && (
                <span className="auth-field-error">{errors.password}</span>
              )}
            </div>

            <div className="field-group">
              <label htmlFor="confirm-password">Confirm New Password</label>
              <div className="auth-password-wrap">
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) {
                      setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                    }
                  }}
                  disabled={loading}
                  style={errors.confirmPassword ? { border: '1px solid #f43f5e' } : undefined}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  aria-pressed={showConfirmPassword}
                >
                  <EyeIcon visible={showConfirmPassword} />
                </button>
              </div>
              {errors.confirmPassword && (
                <span className="auth-field-error">{errors.confirmPassword}</span>
              )}
            </div>

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? 'Resetting Password…' : 'Reset Password'}
            </button>
          </form>
        )}

        {!successMessage && (
          <div className="auth-alt-action">
            Need a new link?{' '}
            <Link to={`/forgot-password?type=${accountConfig.type}`}>Request again</Link>
            {' · '}
            <Link to={accountConfig.loginPath}>Back to Login</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
