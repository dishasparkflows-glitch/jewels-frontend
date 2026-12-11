import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { HiOutlineArrowLeft } from 'react-icons/hi';
import {
  formatInr,
  getProductDetailPath,
  getProductPrice,
  getProductTitle,
} from '../../../../../shared/utils/media';
import WishlistHeartButton from '../../WishlistHeartButton';
import ProductCardMedia from '../../ProductCardMedia';
import { useCurrency } from '../../../contexts/CurrencyContext';

/**
 * 6-column Most Liked / Curated Creations product strip rendered below reviews.
 */
export default function ProductSimilarPieces({ similarProducts = [], categoryObj = null }) {
  useCurrency();
  if (!Array.isArray(similarProducts) || similarProducts.length === 0) return null;

  const categoryTarget =
    typeof categoryObj === 'string'
      ? categoryObj
      : categoryObj?.slug || categoryObj?._id || '';

  return (
    <section className="border-t border-[#eceaf6] bg-gradient-to-b from-[#faf9ff]/60 to-white">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
        <div className="relative text-center mb-6 sm:mb-8">
          <div>
            <h2 className="fb-brand-font text-xl sm:text-2xl font-medium text-[#2c2c54]">
              Most Liked Creations
            </h2>
          </div>
          <Link
            to={categoryTarget ? `/shop?category=${encodeURIComponent(categoryTarget)}` : '/shop'}
            className="mt-3 sm:mt-0 sm:absolute sm:right-0 sm:bottom-0.5 inline-flex items-center gap-1.5 rounded-full border border-[#dcd7f3] bg-white px-4 py-1.5 text-xs font-semibold text-[#2c2c54] hover:border-[#2c2c54] hover:text-[#2c2c54] transition-colors shrink-0"
          >
            <span>View All</span>
            <HiOutlineArrowLeft className="h-3.5 w-3.5 rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-3.5 md:gap-4">
          {similarProducts.map((rel) => {
            const relTitle = getProductTitle(rel);
            const relPrice = getProductPrice(rel);
            const relMetalColors = Array.isArray(rel?.metalColors)
              ? rel.metalColors.slice(0, 4)
              : [];
            return (
              <Link
                key={rel._id}
                to={getProductDetailPath(rel)}
                state={{ previewProduct: rel }}
                className="fb-shine-card group flex flex-col overflow-hidden rounded-2xl border border-[#eceaf6] bg-white hover:border-[#2c2c54]/45 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(36,27,82,0.08)] transition-all duration-300"
              >
                <div className="relative aspect-square bg-[#f7f6fd] overflow-hidden">
                  <WishlistHeartButton product={rel} />
                  <ProductCardMedia item={rel} title={relTitle} />
                </div>
                <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
                  <div>
                    {relMetalColors.length > 0 && (
                      <div className="flex items-center gap-1.5 mb-2">
                        {relMetalColors.map((mc, mcIdx) => (
                          <span
                            key={mc._id || mc.name || mcIdx}
                            title={mc.name}
                            className="h-2.5 w-2.5 rounded-full border border-[#2c2c54]/15 shadow-2xs"
                            style={{
                              background: mc.colorCodeEnd
                                ? `linear-gradient(135deg, ${mc.colorCode || '#e5c97b'}, ${mc.colorCodeEnd})`
                                : mc.colorCode || '#e5c97b',
                            }}
                          />
                        ))}
                      </div>
                    )}
                    <h3 className="line-clamp-2 min-h-[2.25rem] text-xs sm:text-[13px] font-medium leading-snug text-[#2c2c54] group-hover:text-[#2c2c54] transition-colors">
                      {relTitle}
                    </h3>
                  </div>

                  {relPrice !== undefined && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-[#f3f1fb]">
                      <p className="text-xs sm:text-sm font-semibold text-[#2c2c54]">
                        {formatInr(relPrice)}
                      </p>
                      <span className="shrink-0 whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-[#2c2c54] opacity-80 group-hover:opacity-100">
                        View →
                      </span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

ProductSimilarPieces.propTypes = {
  similarProducts: PropTypes.arrayOf(PropTypes.object),
  categoryObj: PropTypes.oneOfType([PropTypes.object, PropTypes.string]),
};
