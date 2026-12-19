import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { HiOutlineArrowLeft, HiOutlineMail } from 'react-icons/hi';
import { authAPI } from '../../../shared/api/services';
import { useAuth } from '../contexts/AuthContext';
import AuthShell from '../components/AuthShell';

export default function ForgotPassword({ storeSettings }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const initialEmail =
    typeof location.state?.email === 'string' && location.state.email.includes('@')
      ? location.state.email.trim()
      : '';
  const returnTo = location.state?.from;

  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      toast.error('Please enter your email address');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    try {
      const { data } = await authAPI.requestPasswordReset({
        email: cleanEmail,
        portal: 'storefront',
      });
      setSent(true);
      toast.success(data?.message || 'Check your email for a password reset link.');
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        'Unable to send a reset link. Please try again.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      storeSettings={storeSettings}
      seoTitle="Forgot Password"
      title={sent ? 'Check Your Inbox' : 'Forgot Password'}
      subtitle={
        sent
          ? 'If an account exists for that email, a secure password reset link has been sent.'
          : "Enter your registered email address and we'll send you a secure link to reset your password."
      }
    >
      {errorMessage && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {errorMessage}
        </div>
      )}

      {!sent ? (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="forgot-email"
              className="block text-xs font-semibold text-[#2c2c54] mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <HiOutlineMail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8b84a8]" />
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="you@example.com"
                className="w-full h-11 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] pl-10 pr-3.5 text-xs sm:text-[13px] text-[#2c2c54] placeholder:text-[#8b84a8] focus:border-[#2c2c54] focus:bg-white focus:outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-full bg-[#2c2c54] text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-[#3a2e78] disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? 'Sending Reset Link…' : 'Send Reset Link'}
          </button>
        </form>
      ) : (
        <div className="mt-6 rounded-2xl border border-[#eceaf6] bg-[#faf9ff] p-5 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f2f0fa] text-[#2c2c54]">
            <HiOutlineMail className="h-6 w-6" />
          </div>
          <p className="text-xs leading-relaxed text-[#5a527a]">
            We sent reset instructions to{' '}
            <span className="font-semibold text-[#2c2c54]">{email.trim()}</span>.
            Please check your inbox and spam folder.
          </p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="text-xs font-semibold text-[#2c2c54] hover:underline underline-offset-2 cursor-pointer"
          >
            Didn&apos;t receive the email? Try again
          </button>
        </div>
      )}

      <div className="mt-6 text-center">
        <Link
          to="/login"
          state={{ from: returnTo }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5a527a] hover:text-[#2c2c54] transition"
        >
          <HiOutlineArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </AuthShell>
  );
}
