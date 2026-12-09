import { useEffect, useMemo } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import toast, { Toaster, ToastBar } from 'react-hot-toast';
import { HiOutlineX } from 'react-icons/hi';
import './styles/index.css';
import { AuthProvider } from './contexts/AuthContext';
import { BootstrapProvider } from './contexts/BootstrapContext';
import { CurrencyProvider } from './contexts/CurrencyContext';
import Home from './pages/Home';
import Shop from './pages/Shop';
import CustomDesign from './pages/CustomDesign';
import ProductDetail from './pages/ProductDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import ContactUs from './pages/ContactUs';
import Wishlist from './pages/Wishlist';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import OrderFailed from './pages/OrderFailed';
import Profile from './pages/Profile';
import Stores from './pages/Stores';
import SeasonalEffectOverlay from './components/SeasonalEffectOverlay';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname, search]);
  return null;
}

export default function App({ storeSettings, bootstrapData }) {
  const themeStyle = useMemo(() => {
    const themeColors = bootstrapData?.websiteConfig?.theme?.config?.colors || {};
    const primary = themeColors.primary && themeColors.primary.toLowerCase() !== '#8b6c3a'
      ? themeColors.primary
      : null;
    const accent = themeColors.accent && themeColors.accent.toLowerCase() !== '#a67536'
      ? themeColors.accent
      : null;
    if (!primary && !accent) return undefined;
    return {
      ...(primary ? { '--fc-aurora-secondary': primary } : {}),
      ...(accent ? { '--fc-aurora-primary': accent } : {}),
    };
  }, [bootstrapData?.websiteConfig?.theme?.config?.colors]);

  return (
    <div className="frontend-c" style={themeStyle}>
      <BootstrapProvider value={bootstrapData}>
      <CurrencyProvider storeSettings={storeSettings}>
      <AuthProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ScrollToTop />
          <Toaster
            position="top-right"
            gutter={10}
            containerStyle={{
              top: 20,
              right: 20,
              zIndex: 99999999,
            }}
            toastOptions={{
              duration: 4000,
              style: {
                background: 'linear-gradient(135deg, #2c2c54 0%, #32266e 100%)',
                color: '#ffffff',
                borderRadius: '16px',
                padding: '10px 14px',
                fontSize: '13px',
                maxWidth: '380px',
                border: '1px solid rgba(234, 232, 255, 0.24)',
                boxShadow: '0 14px 36px rgba(36, 27, 82, 0.28)',
              },
              success: {
                iconTheme: {
                  primary: '#34d399',
                  secondary: '#2c2c54',
                },
              },
              error: {
                iconTheme: {
                  primary: '#fb7185',
                  secondary: '#2c2c54',
                },
              },
            }}
          >
            {(t) => (
              <ToastBar toast={t}>
                {({ icon, message }) => (
                  <div className="flex items-center gap-2.5 w-full">
                    <span className="shrink-0">{icon}</span>
                    <div className="flex-1 text-xs sm:text-[13px] font-medium leading-snug tracking-[0.01em] text-white [&>div]:m-0">
                      {message}
                    </div>
                    {t.type !== 'loading' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toast.dismiss(t.id);
                        }}
                        className="ml-1 p-1 rounded-full text-[#cfc9f2] hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
                        title="Close"
                        aria-label="Close notification"
                      >
                        <HiOutlineX className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </ToastBar>
            )}
          </Toaster>
          <SeasonalEffectOverlay storeSettings={storeSettings} />
          <Routes>
            <Route
              path="/"
              element={<Home storeSettings={storeSettings} bootstrapData={bootstrapData} />}
            />
            <Route path="/shop" element={<Shop storeSettings={storeSettings} />} />
            <Route path="/product/:slug" element={<ProductDetail storeSettings={storeSettings} />} />
            <Route path="/products/:slug" element={<ProductDetail storeSettings={storeSettings} />} />
            <Route
              path="/custom-design"
              element={<CustomDesign storeSettings={storeSettings} categories={bootstrapData?.categories} />}
            />
            <Route
              path="/custom-jewellery"
              element={<CustomDesign storeSettings={storeSettings} categories={bootstrapData?.categories} />}
            />
            <Route path="/contact-us" element={<ContactUs storeSettings={storeSettings} />} />
            <Route path="/contact" element={<ContactUs storeSettings={storeSettings} />} />
            <Route path="/wishlist" element={<Wishlist storeSettings={storeSettings} />} />
            <Route path="/cart" element={<Cart storeSettings={storeSettings} />} />
            <Route path="/checkout" element={<Checkout storeSettings={storeSettings} />} />
            <Route path="/order-success" element={<OrderSuccess storeSettings={storeSettings} />} />
            <Route path="/order-failed" element={<OrderFailed storeSettings={storeSettings} />} />
            <Route path="/login" element={<Login storeSettings={storeSettings} />} />
            <Route path="/register" element={<Register storeSettings={storeSettings} />} />
            <Route path="/profile" element={<Profile storeSettings={storeSettings} />} />
            <Route path="/stores" element={<Stores storeSettings={storeSettings} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
      </CurrencyProvider>
      </BootstrapProvider>
    </div>
  );
}
