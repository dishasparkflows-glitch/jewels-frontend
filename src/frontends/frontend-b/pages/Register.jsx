import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineLockClosed,
  HiOutlineMail,
  HiOutlineSparkles,
  HiOutlineShieldCheck,
  HiOutlineUser,
} from 'react-icons/hi';
import { authAPI, otpAPI } from '../../../shared/api/services';
import PhoneInput from '../../../shared/components/PhoneInput';
import OtpVerificationModal from '../../../shared/components/OtpVerificationModal';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';

export default function Register({ storeSettings }) {
  const { register, loginWithGoogle, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [countryCode, setCountryCode] = useState('+91');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [devOtp, setDevOtp] = useState('');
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
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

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
                await loginWithGoogle(credential);
                toast.success(`Welcome to ${brandName}!`, { icon: '✨' });
                navigate(destination, { replace: true });
              } catch (err) {
                toast.error(err?.response?.data?.message || 'Google sign-up failed');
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
  }, [brandName, destination, loginWithGoogle, navigate]);

  const formattedCountryCode = (countryCode || '+91').trim().startsWith('+')
    ? (countryCode || '+91').trim()
    : `+${(countryCode || '91').trim()}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const nameParts = form.fullName.trim().split(/\s+/).filter(Boolean);
    if (!nameParts.length) {
      toast.error('Please enter your full name');
      return;
    }

    const email = form.email.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email address');
      return;
    }

    const cleanPhone = String(form.phone || '').replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      toast.error('Please enter a valid 10-digit mobile number');
      return;
    }

    if (!form.password || form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    const isOtpRequired = storeSettings?.featureFlags?.enableRegistrationOtp !== false;

    if (!isOtpRequired) {
      setLoading(true);
      const toastId = toast.loading('Creating your account...');
      try {
        await authAPI.checkAvailability({ email, phone: cleanPhone });
        await register({
          profile: {
            firstName: nameParts[0],
            lastName: nameParts.slice(1).join(' ') || 'Customer',
            phone: cleanPhone,
            countryCode: formattedCountryCode,
            isPhoneVerified: false,
          },
          auth: {
            email,
            password: form.password,
          },
        });
        toast.success(`Welcome to ${brandName}!`, { id: toastId, icon: '✨' });
        navigate(destination, { replace: true });
      } catch (err) {
        const msg = err?.response?.data?.message || 'Registration failed';
        setErrorMessage(msg);
        toast.error(msg, { id: toastId });
      } finally {
        setLoading(false);
      }
      return;
    }

    setSendingOtp(true);
    const toastId = toast.loading('Sending verification code...');
    try {
      await authAPI.checkAvailability({ email, phone: cleanPhone });
      const otpResp = await otpAPI.send({
        phone: cleanPhone,
        countryCode: formattedCountryCode,
        purpose: 'registration',
      });
      const resData = otpResp?.data?.data || otpResp?.data;
      if (resData?.devOtp) {
        setDevOtp(resData.devOtp);
      }
      toast.success('OTP sent to your mobile number', { id: toastId });
      setShowOtpModal(true);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Could not send verification code';
      setErrorMessage(msg);
      toast.error(msg, { id: toastId });
    } finally {
      setSendingOtp(false);
    }
  };

  const handleOtpVerified = async (verifyData) => {
    setShowOtpModal(false);
    setLoading(true);
    setErrorMessage('');

    const nameParts = form.fullName.trim().split(/\s+/).filter(Boolean);
    const cleanPhone = String(form.phone || '').replace(/\D/g, '');

    try {
      await register({
        profile: {
          firstName: nameParts[0],
          lastName: nameParts.slice(1).join(' ') || 'Customer',
          phone: cleanPhone,
          countryCode: formattedCountryCode,
          isPhoneVerified: true,
        },
        auth: {
          email: form.email.trim().toLowerCase(),
          password: form.password,
        },
        verificationToken: verifyData?.verificationToken,
      });
      toast.success(`Welcome to ${brandName}!`, { icon: '✨' });
      navigate(destination, { replace: true });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Registration failed';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="frontend-b flex flex-col">
      <SEO
        title="Create Account"
        description="Create your fine jewellery store account to manage orders and wishlists."
        noindex
        storeSettings={storeSettings}
      />
      <Header storeSettings={storeSettings} />

      <main className="flex-1 bg-[#faf9ff] py-8 sm:py-14 px-3 sm:px-6">
        <div className="mx-auto grid max-w-[940px] overflow-hidden rounded-3xl border border-[#eceaf6] bg-white shadow-xl md:grid-cols-[1.12fr_0.88fr]">
          {/* Left: Form */}
          <section className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-11">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#6f57d2]">
                Join {brandName}
              </p>
              <h1 className="fb-brand-font mt-1 text-2xl sm:text-[28px] font-medium text-[#241b52]">
                Create Account
              </h1>
            </div>

            {errorMessage && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                  Full Name *
                </label>
                <div className="relative">
                  <HiOutlineUser className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8b84a8]" />
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Enter your full name"
                    className="w-full h-11 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] pl-10 pr-3.5 text-xs sm:text-[13px] text-[#241b52] placeholder:text-[#8b84a8] focus:border-[#6f57d2] focus:bg-white focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                  Email Address *
                </label>
                <div className="relative">
                  <HiOutlineMail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8b84a8]" />
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@example.com"
                    className="w-full h-11 rounded-xl border border-[#dcd7f3] bg-[#fcfbff] pl-10 pr-3.5 text-xs sm:text-[13px] text-[#241b52] placeholder:text-[#8b84a8] focus:border-[#6f57d2] focus:bg-white focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                  Mobile Number *
                </label>
                <PhoneInput
                  value={form.phone}
                  onChange={(phone) => setForm((p) => ({ ...p, phone }))}
                  countryCode={countryCode}
                  onCountryCodeChange={(code) => setCountryCode(code)}
                  placeholder="Mobile number"
                  variant="lavender"
                  accentColor="#6f57d2"
                  buttonClassName="flex h-full items-center gap-1.5 px-3 text-xs font-medium text-[#241b52] hover:bg-[#eae8ff]/50 border-r border-[#dcd7f3] rounded-l-xl outline-none cursor-pointer select-none"
                  inputClassName="text-xs sm:text-[13px] text-[#241b52] placeholder:text-[#8b84a8]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#241b52] mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <HiOutlineLockClosed className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8b84a8]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder="Minimum 6 characters"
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
                disabled={loading || sendingOtp}
                className="w-full h-11 rounded-full bg-[#241b52] text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-[#3a2e78] disabled:opacity-50 transition cursor-pointer"
              >
                {sendingOtp
                  ? 'Sending Verification Code…'
                  : loading
                    ? 'Creating Account…'
                    : 'Create Account'}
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
              Already have an account?{' '}
              <Link
                to="/login"
                state={{ from: returnTo }}
                className="font-semibold text-[#6f57d2] hover:text-[#241b52] underline underline-offset-2"
              >
                Sign in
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
                Exclusive Privileges
              </span>
            </div>

            <div className="relative z-10 space-y-4">
              <h2 className="fb-brand-font text-2xl leading-snug">
                Begin Your Jewellery Journey
              </h2>
              <p className="text-xs leading-relaxed text-[#e8e5ff]/90">
                Enjoy early access to signature bridal drops, festive editions, and personal appointments at our studios.
              </p>
              <div className="flex items-center gap-2 pt-2 text-[11px] font-medium text-[#dad6f6]">
                <HiOutlineShieldCheck className="h-4 w-4 text-[#c89216]" />
                <span>15-Day Returns &amp; Lifetime Exchange Guarantee</span>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer storeSettings={storeSettings} />

      <OtpVerificationModal
        isOpen={showOtpModal}
        onClose={() => setShowOtpModal(false)}
        phone={form.phone}
        countryCode={formattedCountryCode}
        purpose="registration"
        title="Verify Your Mobile Number"
        initialDevOtp={devOtp}
        accentColor="#241b52"
        onVerified={handleOtpVerified}
      />
    </div>
  );
}
