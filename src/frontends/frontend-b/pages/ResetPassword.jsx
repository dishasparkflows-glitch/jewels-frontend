import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiOutlineArrowLeft,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineLockClosed,
} from 'react-icons/hi';
import { authAPI } from '../../../shared/api/services';
import AuthShell from '../components/AuthShell';

export default function ResetPassword({ storeSettings }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      const msg = 'Password must be at least 6 characters';
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }
    if (password !== confirmPassword) {
      const msg = 'Passwords do not match';
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    setErrorMessage('');
    try {
      await authAPI.resetPassword({ token, newPassword: password });
      toast.success('Password reset successfully! Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        'This reset link is invalid or has expired.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      storeSettings={storeSettings}
      seoTitle="Reset Password"
      title="Reset Password"
      subtitle="Choose a strong new password to secure your account."
    >
      {errorMessage && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {errorMessage}
        </div>
      )}

      {token ? (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="reset-new-password"
              className="block text-xs font-semibold text-[#2c2c54] mb-1.5"
            >
              New Password
            </label>
            <div className="relative">
              <HiOutlineLockClosed className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8b84a8]" />
              <input
                id="reset-new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={6}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="Minimum 6 characters"
                className="w-full h-11 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] pl-10 pr-10 text-xs sm:text-[13px] text-[#2c2c54] placeholder:text-[#8b84a8] focus:border-[#2c2c54] focus:bg-white focus:outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b84a8] hover:text-[#2c2c54] cursor-pointer"
              >
                {showPassword ? (
                  <HiOutlineEyeOff className="h-4 w-4" />
                ) : (
                  <HiOutlineEye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="reset-confirm-password"
              className="block text-xs font-semibold text-[#2c2c54] mb-1.5"
            >
              Confirm Password
            </label>
            <div className="relative">
              <HiOutlineLockClosed className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8b84a8]" />
              <input
                id="reset-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={6}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="Re-enter your new password"
                className="w-full h-11 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] pl-10 pr-10 text-xs sm:text-[13px] text-[#2c2c54] placeholder:text-[#8b84a8] focus:border-[#2c2c54] focus:bg-white focus:outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((p) => !p)}
                aria-label={
                  showConfirmPassword ? 'Hide password' : 'Show password'
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b84a8] hover:text-[#2c2c54] cursor-pointer"
              >
                {showConfirmPassword ? (
                  <HiOutlineEyeOff className="h-4 w-4" />
                ) : (
                  <HiOutlineEye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-full bg-[#2c2c54] text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-[#3a2e78] disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? 'Saving New Password…' : 'Save New Password'}
          </button>
        </form>
      ) : (
        <div className="mt-6 rounded-2xl border border-[#eceaf6] bg-[#faf9ff] p-5 text-center space-y-4">
          <p className="text-xs leading-relaxed text-[#5a527a]">
            This password reset link is missing or invalid. Please request a fresh
            reset link to continue.
          </p>
          <Link
            to="/forgot-password"
            className="inline-flex h-10 items-center justify-center rounded-full bg-[#2c2c54] px-6 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#3a2e78] transition"
          >
            Request New Reset Link
          </Link>
        </div>
      )}

      <div className="mt-6 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5a527a] hover:text-[#2c2c54] transition"
        >
          <HiOutlineArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </AuthShell>
  );
}
