import { Link, useSearchParams } from 'react-router-dom';
import { HiOutlinePhone, HiOutlineRefresh, HiOutlineXCircle } from 'react-icons/hi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../../../shared/components/SEO';

export default function OrderFailed({ storeSettings }) {
  const [searchParams] = useSearchParams();
  const orderNumber = searchParams.get('orderNumber');
  const errorMsg = searchParams.get('error') || 'The transaction could not be processed.';
  const supportPhone = String(storeSettings?.businessDetails?.mobileNumber || '').trim();

  return (
    <div className="frontend-b flex min-h-screen flex-col bg-[#faf9ff]">
      <SEO
        title="Order Failed"
        description="We could not complete your order payment. Review details or try again."
        noindex
        storeSettings={storeSettings}
      />
      <Header storeSettings={storeSettings} />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-14 text-center sm:px-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600">
          <HiOutlineXCircle className="h-9 w-9" />
        </div>

        <h1 className="fb-brand-font mt-5 text-2xl sm:text-3xl font-medium text-[#241b52]">
          Payment Unsuccessful
        </h1>
        <p className="mt-2 text-sm text-[#5a527a]">{errorMsg}</p>

        {orderNumber && (
          <p className="mt-2 rounded-full border border-[#eceaf6] bg-white px-3.5 py-1 text-xs font-mono text-[#5a527a]">
            Order Reference: {orderNumber}
          </p>
        )}

        <p className="mt-4 text-xs leading-relaxed text-[#7c749d]">
          If any amount was debited from your bank or card account, it will automatically be refunded to your original payment method within 5-7 working days.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 w-full">
          <Link
            to="/checkout"
            className="w-full sm:w-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#241b52] px-7 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#6f57d2] transition shadow-xs"
          >
            <HiOutlineRefresh className="h-4 w-4" />
            <span>Try Again</span>
          </Link>
          {supportPhone ? (
            <a
              href={`tel:${supportPhone}`}
              className="w-full sm:w-auto inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#dcd7f3] bg-white px-6 text-xs font-semibold text-[#241b52] hover:bg-[#f4f2ff] transition"
            >
              <HiOutlinePhone className="h-4 w-4 text-[#6f57d2]" />
              <span>Contact Concierge</span>
            </a>
          ) : (
            <Link
              to="/contact-us"
              className="w-full sm:w-auto inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#dcd7f3] bg-white px-6 text-xs font-semibold text-[#241b52] hover:bg-[#f4f2ff] transition"
            >
              <HiOutlinePhone className="h-4 w-4 text-[#6f57d2]" />
              <span>Contact Concierge</span>
            </Link>
          )}
        </div>
      </main>

      <Footer storeSettings={storeSettings} />
    </div>
  );
}
