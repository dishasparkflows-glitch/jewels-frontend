import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { productsAPI } from '../../../shared/api/services';
import Header from '../components/Header';

export default function Shop({ storeSettings }) {
  const [searchParams] = useSearchParams();
  const category = searchParams.get('category') || '';
  const search = searchParams.get('search') || '';
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    productsAPI
      .getAll({
        limit: 24,
        status: 'active',
        ...(category ? { category } : {}),
        ...(search ? { search } : {}),
      })
      .then((res) => {
        if (!active) return;
        const list = res?.data?.data?.items || res?.data?.data || [];
        setProducts(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, search]);

  return (
    <div className="frontend-b flex flex-col">
      <Header storeSettings={storeSettings} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-10 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#eceaf6] pb-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f57d2]">
              Fine Jewellery Catalog
            </p>
            <h1 className="fb-brand-font text-2xl font-medium text-[#241b52] capitalize">
              {search ? `Search: "${search}"` : category ? category.replace(/-/g, ' ') : 'All Jewellery'}
            </h1>
          </div>
          <Link
            to="/"
            className="rounded-full border border-[#dcd8fa] px-4 py-1.5 text-xs font-medium text-[#241b52] hover:bg-[#eae8ff] transition"
          >
            Back to Home
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-72 animate-pulse rounded-2xl bg-[#eae8ff]/50" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-[#eceaf6] bg-[#faf9ff] py-16 text-center text-sm text-[#5a527a]">
            No jewellery items found for this selection.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {products.map((item) => {
              const title = item.basicInfo?.title || item.title || item.name || 'Fine Jewellery';
              const img =
                item.media?.thumbnail?.url ||
                item.media?.images?.[0]?.url ||
                item.thumbnail?.url ||
                item.image?.url ||
                '';
              const price = item.pricing?.salePrice || item.pricing?.mrp || item.price;

              return (
                <article
                  key={item._id}
                  className="group overflow-hidden rounded-2xl border border-[#eceaf6] bg-white hover:border-[#6f57d2]/40 hover:shadow-md transition"
                >
                  <div className="aspect-square bg-[#f7f6fd] overflow-hidden">
                    {img ? (
                      <img
                        src={img}
                        alt={title}
                        className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[#8d86aa]">
                        No Image
                      </div>
                    )}
                  </div>
                  <div className="p-3.5">
                    <h2 className="truncate text-xs sm:text-sm font-medium text-[#241b52]">{title}</h2>
                    {price !== undefined && (
                      <p className="mt-1 text-xs font-semibold text-[#6f57d2]">
                        ₹{Number(price).toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
