import SharedSEO from '../../../../shared/components/SEO';
import { useStoreSettings } from '../../contexts/StoreSettingsContext';

export default function SEO(props) {
  const { brandName, settings } = useStoreSettings();
  return <SharedSEO brandName={brandName} storeSettings={settings} {...props} />;
}
