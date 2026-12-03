/**
 * Jewelry Sizing Engine Utility
 *
 * Re-exports shared sizing helpers from src/shared/utils/productPricing.js.
 */

import {
  extractSizingConfig,
  getCategorySizeLabel,
  sortSizesNumerically,
  calculateSizeAdjustedMetalWeight,
} from '../../../shared/utils/productPricing';

export {
  extractSizingConfig,
  getCategorySizeLabel,
  sortSizesNumerically,
  calculateSizeAdjustedMetalWeight,
};

/**
 * Checks if a given category object or string represents a Ring
 */
export const isRingCategory = (category) => {
  const config = extractSizingConfig(category);
  if (config?.sizeLabel) {
    return config.sizeLabel.toLowerCase().includes('us') || config.sizeLabel.toLowerCase().includes('ring');
  }
  const name = (typeof category === 'object' ? (category?.name || '') : String(category || '')).toLowerCase();
  return name.includes('ring') && !name.includes('earring');
};
