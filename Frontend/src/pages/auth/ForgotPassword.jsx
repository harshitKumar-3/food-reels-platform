import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import '../../styles/auth-shared.css';
import API from '../../utils/api';
import { getAccountConfig, isValidEmail } from '../../utils/authReset';

const ForgotPassword = () => {
  const [searchParams] = useSearchParams();
  const accountType = searchParams.get('type');
  const accountConfig = getAccountConfig(accountType);

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !accountConfig) return;

    setEmailError('');
    setServerError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError('Email is required');
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setEmailError('Enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const response = await API.post(accountConfig.forgotEndpoint, {
        email: trimmedEmail,
      });
      setSuccessMessage(
        response.data?.message ||
          'If an account exists with this email, a password reset link has been sent.'
      );
      setEmail('');
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        'Unable to process your request right now. Please try again.';
      setServerError(message);
    } finally {
      setLoading(false);
    }
  };

  if (!accountConfig) {
    return (
      <div className="auth-page-wrapper">
        <div className="auth-card" role="region" aria-labelledby="forgot-password-title">
          <header>
            <h1 id="forgot-password-title" className="auth-title">
              Forgot Password?
            </h1>
            <p className="auth-subtitle">
              Choose the account type you want to recover.
            </p>
          </header>

          <div className="auth-alert auth-alert--error">
            Please select either Customer or Food Partner to reset your password.
          </div>

          <div className="auth-choice-actions">
            <Link className="auth-submit" to="/forgot-password?type=user">
              Customer Password Reset
            </Link>
            <Link className="auth-submit auth-submit--secondary" to="/forgot-password?type=food-partner">
              Food Partner Password Reset
            </Link>
          </div>

          <div className="auth-alt-action">
            <Link to="/user/login">← Back to Customer Login</Link>
            {' · '}
            <Link to="/food-partner/login">Partner Login</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card" role="region" aria-labelledby="forgot-password-title">
        <header>
          <span className="auth-role-badge">{accountConfig.label} Account</span>
          <h1 id="forgot-password-title" className="auth-title">
            Forgot Password?
          </h1>
          <p className="auth-subtitle">
            Enter your registered email address and we&apos;ll send you a link to reset your password.
          </p>
        </header>

        {serverError && (
          <div className="auth-alert auth-alert--error" role="alert">
            {serverError}
          </div>
        )}

        {successMessage && (
          <div className="auth-alert auth-alert--success" role="status">
            {successMessage}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="field-group">
            <label htmlFor="forgot-email">Email</label>
            <input
              id="forgot-email"
              name="email"
              type="email"
              placeholder={accountConfig.placeholderEmail}
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError('');
              }}
              disabled={loading}
              style={emailError ? { border: '1px solid #f43f5e' } : undefined}
            />
            {emailError && (
              <span className="auth-field-error">{emailError}</span>
            )}
          </div>

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? 'Sending Reset Link…' : 'Send Reset Link'}
          </button>
        </form>

        <div className="auth-alt-action">
          Remembered your password?{' '}
          <Link to={accountConfig.loginPath}>Back to {accountConfig.label} Login</Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
