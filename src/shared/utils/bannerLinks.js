/**
 * Resolves the destination shop URL for a collection banner tile.
 * When search keywords are configured on a tile, redirects with `?search=`
 * instead of filtering by category.
 */
export function buildCollectionTileLink(tile, banner = null) {
  const keywords = String(tile?.keywords || '').trim();
  if (keywords) {
    return `/shop?search=${encodeURIComponent(keywords)}`;
  }

  const cat = tile?.categoryId || banner?.display?.categoryId;
  const catKey = cat?.slug || cat?._id || '';
  return catKey ? `/shop?category=${encodeURIComponent(catKey)}` : '/shop';
}

/**
 * Resolves a concise editorial CTA label for collection tiles using tile category/keywords.
 */
export function buildCollectionTileCtaLabel(tile, banner = null) {
  const customTitle = String(tile?.title || '').trim();
  const cat = tile?.categoryId || banner?.display?.categoryId;
  const catName = String(cat?.name || '').trim();
  const keywords = String(tile?.keywords || '').trim();

  if (customTitle && catName && customTitle.toLowerCase() !== catName.toLowerCase()) {
    return `Shop ${catName}`;
  }
  if (customTitle && keywords && customTitle.toLowerCase() !== keywords.toLowerCase()) {
    return `Shop ${keywords}`;
  }
  return 'Shop Now';
}
