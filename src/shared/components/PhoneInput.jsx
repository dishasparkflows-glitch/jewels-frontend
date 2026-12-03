import { useId } from 'react';
import { HiOutlineDeviceMobile } from 'react-icons/hi';
import CountryCodeSelect from './CountryCodeSelect';

export default function PhoneInput({
  value = '',
  onChange,
  countryCode = '+91',
  onCountryCodeChange,
  placeholder = 'Mobile Number',
  required = false,
  disabled = false,
  size = 'md',
  variant = 'default',
  showIcon = false,
  icon,
  accentColor,
  className = '',
  buttonClassName = '',
  menuClassName = '',
  inputClassName = '',
  direction = 'auto',
  id,
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  const sizeClasses = {
    sm: 'h-9 text-xs',
    md: 'h-11 text-sm',
    lg: 'h-12 text-sm',
  };
  const currentSize = sizeClasses[size] || sizeClasses.md;

  const variantStyles = {
    default: 'rounded-xl border border-stone-200 bg-white input-theme-focus-within',
    profile: 'rounded-xl border border-[#e5ded5] hover:border-[#bdae99] bg-white shadow-2xs input-theme-focus-within',
    lavender: 'rounded-xl border border-[#dcd7f3] bg-[#fcfbff] focus-within:border-[#6f57d2] focus-within:bg-white',
  };
  const containerVariant = variantStyles[variant] || variantStyles.default;

  const isLavender = variant === 'lavender';
  const resolvedAccentColor =
    accentColor || (isLavender ? 'var(--fb-aurora-secondary, #6f57d2)' : undefined);

  const cleanPhone = (val, code) => {
    if (!val) return '';
    const s = String(val).trim();
    if (code && s.startsWith(code)) {
      return s.slice(code.length).trim();
    }
    return s;
  };

  const displayValue = cleanPhone(value, countryCode);

  const handleInputChange = (e) => {
    const raw = e.target.value;
    const clean = cleanPhone(raw, countryCode);
    if (onChange) onChange(clean);
  };

  const defaultButtonClass = isLavender
    ? `flex h-full items-center gap-1.5 ${
        size === 'sm' ? 'px-2 text-xs' : 'px-3 text-xs sm:text-sm'
      } rounded-l-xl text-[#241b52] transition hover:bg-[#eae8ff]/50 border-r border-[#dcd7f3] outline-none cursor-pointer select-none`
    : `flex h-full items-center gap-1.5 ${
        size === 'sm' ? 'px-2 text-xs' : 'px-3 text-xs sm:text-sm'
      } rounded-l-xl text-stone-800 transition hover:bg-stone-50 border-r border-stone-200 outline-none cursor-pointer select-none`;

  return (
    <div
      className={`flex ${currentSize.split(' ')[0]} w-full items-center ${containerVariant} transition ${className}`}
    >
      {showIcon && (
        <span className="flex items-center pl-2.5 sm:pl-3 shrink-0 text-stone-400">
          {icon || (
            <HiOutlineDeviceMobile
              className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'}
            />
          )}
        </span>
      )}

      <CountryCodeSelect
        value={countryCode}
        onChange={(dialCode, country) => {
          if (onCountryCodeChange) onCountryCodeChange(dialCode, country);
        }}
        disabled={disabled}
        size={size}
        direction={direction}
        accentColor={resolvedAccentColor}
        className="h-full shrink-0"
        buttonClassName={buttonClassName || defaultButtonClass}
        menuClassName={menuClassName}
      />

      <label className="sr-only" htmlFor={inputId}>
        {placeholder}
      </label>
      <input
        id={inputId}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={displayValue}
        onChange={handleInputChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className={`min-w-0 flex-1 bg-transparent ${
          size === 'sm' ? 'px-2 text-base sm:text-xs' : 'px-3 text-base sm:text-sm'
        } text-stone-800 outline-none placeholder:text-stone-400 ${inputClassName}`}
      />
    </div>
  );
}
