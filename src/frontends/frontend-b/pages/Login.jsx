import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineLockClosed,
  HiOutlineMail,
  HiOutlineSparkles,
  HiOutlineShieldCheck,
} from 'react-icons/hi';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';

export default function Login({ storeSettings }) {
  const { login, loginWithGoogle, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [googleReady, setGoogleReady] = useState(false);
  const googleButtonRef = useRef(null);
  const googleInitRef = useRef(false);

  const brandName = (storeSettings?.businessDetails?.companyName || 'NEIRAH').toUpperCase();
  const authBannerUrl = storeSettings?.loginModalImage?.url || '';
  const returnTo = location.state?.from;

  const destination = returnTo
    ? typeof returnTo === 'string'
      ? returnTo
      : `${returnTo.pathname || '/'}${returnTo.search || ''}${returnTo.hash || ''}`
    : '/';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(destination, { replace: true });
    }
  }, [isAuthenticated, navigate, destination]);

  const finishLogin = useCallback(
    (loggedInUser) => {
      const firstName = loggedInUser?.profile?.firstName;
      toast.success(`Welcome back${firstName ? `, ${firstName}` : ''}!`);
      navigate(destination, { replace: true });
    },
    [navigate, destination]
  );

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId || !googleButtonRef.current) return undefined;

    const renderGoogle = () => {
      if (!window.google?.accounts?.id || !googleButtonRef.current) return;
      try {
        if (!googleInitRef.current) {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: async ({ credential }) => {
              try {
                const data = await loginWithGoogle(credential);
                finishLogin(data.user);
              } catch (err) {
                toast.error(err?.response?.data?.message || 'Google sign-in failed');
              }
            },
          });
          googleInitRef.current = true;
        }
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: Math.max(240, Math.floor(googleButtonRef.current.clientWidth || 320)),
        });
        setTimeout(() => {
          if (googleButtonRef.current && googleButtonRef.current.children.length > 0) {
            setGoogleReady(true);
          }
        }, 200);
      } catch {
        // Ignore GSI init error
      }
    };

    let script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', renderGoogle);
    renderGoogle();
    return () => script.removeEventListener('load', renderGoogle);
  }, [finishLogin, loginWithGoogle]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      toast.error('Please enter your email/mobile number and password');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    try {
      const data = await login(identifier.trim(), password);
      finishLogin(data.user);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Invalid email/mobile number or password';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="frontend-b flex flex-col">
      <Header storeSettings={storeSettings} />

      <main className="flex-1 bg-[#faf9ff] py-8 sm:py-14 px-3 sm:px-6">
        <div className="mx-auto grid max-w-[920px] overflow-hidden rounded-3xl border border-[#eceaf6] bg-white shadow-xl md:grid-cols-[1.08fr_0.92fr]">
          {/* Left: Form */}
          <section className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-11">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#6f57d2]">
                {brandName} Member Access
              </p>
              <h1 className="fb-brand-font mt-1 text-2xl sm:text-[28px] font-medium text-[#241b52]">
                Welcome Back
              </h1>
              <p className="mt-1.5 text-xs sm:text-[13px] text-[#5a527a]">
                Sign in with your email address or mobile number to access your account.
              </p>
            </div>

            {errorMessage && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                  Email or Mobile Number
                </label>
                <div className="relative">
                  <HiOutlineMail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8b84a8]" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="you@example.com or 9876543210"
                    className="w-full h-11 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] pl-10 pr-3.5 text-xs sm:text-[13px] text-[#241b52] placeholder:text-[#8b84a8] focus:border-[#6f57d2] focus:bg-white focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <HiOutlineLockClosed className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8b84a8]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full h-11 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] pl-10 pr-10 text-xs sm:text-[13px] text-[#241b52] placeholder:text-[#8b84a8] focus:border-[#6f57d2] focus:bg-white focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b84a8] hover:text-[#241b52] cursor-pointer"
                  >
                    {showPassword ? <HiOutlineEyeOff className="h-4 w-4" /> : <HiOutlineEye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-full bg-[#241b52] text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-[#3a2e78] disabled:opacity-50 transition cursor-pointer"
              >
                {loading ? 'Signing In…' : 'Sign In'}
              </button>
            </form>

            {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
              <div className="mt-5">
                <div className="relative flex items-center justify-center my-4">
                  <span className="h-px flex-1 bg-[#eceaf6]" />
                  <span className="px-3 text-[10px] font-semibold uppercase tracking-widest text-[#8b84a8]">
                    Or
                  </span>
                  <span className="h-px flex-1 bg-[#eceaf6]" />
                </div>
                <div
                  ref={googleButtonRef}
                  className={`flex justify-center ${googleReady ? 'opacity-100' : 'opacity-0 h-0 overflow-hidden'}`}
                />
              </div>
            )}

            <p className="mt-6 text-center text-xs text-[#5a527a]">
              New to {brandName}?{' '}
              <Link
                to="/register"
                state={{ from: returnTo }}
                className="font-semibold text-[#6f57d2] hover:text-[#241b52] underline underline-offset-2"
              >
                Create an account
              </Link>
            </p>
          </section>

          {/* Right: Editorial Panel */}
          <aside className="relative hidden md:flex flex-col justify-between bg-gradient-to-br from-[#241b52] via-[#34276e] to-[#5642a8] p-9 text-white">
            {authBannerUrl ? (
              <img
                src={authBannerUrl}
                alt={`${brandName} showcase`}
                className="absolute inset-0 h-full w-full object-cover opacity-35"
              />
            ) : null}
            <div className="relative z-10 space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#eae8ff]">
                <HiOutlineSparkles className="h-3.5 w-3.5" />
                Fine Jewellery Concierge
              </span>
            </div>

            <div className="relative z-10 space-y-4">
              <h2 className="fb-brand-font text-2xl leading-snug">
                Timeless Craftsmanship Tailored to You
              </h2>
              <p className="text-xs leading-relaxed text-[#e8e5ff]/90">
                Save your bespoke inspirations, track custom CAD requests, and enjoy priority concierge service across every milestone.
              </p>
              <div className="flex items-center gap-2 pt-2 text-[11px] font-medium text-[#dad6f6]">
                <HiOutlineShieldCheck className="h-4 w-4 text-[#c89216]" />
                <span>IGI Certified Diamonds &amp; BIS Hallmarked Gold</span>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
