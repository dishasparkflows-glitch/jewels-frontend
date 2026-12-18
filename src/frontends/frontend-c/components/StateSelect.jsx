import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  HiCheck,
  HiOutlineChevronDown,
  HiOutlineSearch,
  HiOutlineX
} from 'react-icons/hi';

/**
 * Searchable single-select dropdown styled in frontend-c's lavender palette.
 */
export default function StateSelect({
  value = '',
  onChange,
  options = [],
  placeholder = 'Select State *',
  searchPlaceholder = 'Search state...',
  disabled = false,
  id
}) {
  const generatedId = useId();
  const selectId = id || generatedId;

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const pointerInteractingRef = useRef(false);
  const suppressNextFocusRef = useRef(false);

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'object' && opt !== null
          ? {
              value: String(opt.value ?? opt.label ?? ''),
              label: String(opt.label ?? opt.value ?? '')
            }
          : { value: String(opt), label: String(opt) }
      ),
    [options]
  );

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return normalizedOptions;
    return normalizedOptions.filter((opt) =>
      opt.label.toLowerCase().includes(q)
    );
  }, [normalizedOptions, searchQuery]);

  const selectedOption = normalizedOptions.find(
    (opt) => opt.value === String(value)
  );

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setHighlightedIdx(-1);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      searchRef.current?.focus({ preventScroll: true });
    }, 40);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (nextVal) => {
    onChange?.(nextVal);
    suppressNextFocusRef.current = true;
    setIsOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIdx(0);
      } else if (filteredOptions.length > 0) {
        setHighlightedIdx((prev) => (prev + 1) % filteredOptions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIdx(Math.max(0, filteredOptions.length - 1));
      } else if (filteredOptions.length > 0) {
        setHighlightedIdx((prev) =>
          prev <= 0 ? filteredOptions.length - 1 : prev - 1
        );
      }
    } else if (
      e.key === 'Enter' &&
      isOpen &&
      highlightedIdx >= 0 &&
      filteredOptions[highlightedIdx]
    ) {
      e.preventDefault();
      handleSelect(filteredOptions[highlightedIdx].value);
    } else if (e.key === 'Tab') {
      if (isOpen) {
        suppressNextFocusRef.current = true;
        setIsOpen(false);
        triggerRef.current?.focus({ preventScroll: true });
      }
    }
  };

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className="relative w-full text-left"
    >
      <button
        ref={triggerRef}
        id={selectId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onPointerDown={() => {
          pointerInteractingRef.current = true;
        }}
        onFocus={() => {
          if (suppressNextFocusRef.current) {
            suppressNextFocusRef.current = false;
            return;
          }
          if (disabled || pointerInteractingRef.current) return;
          setIsOpen(true);
        }}
        onClick={() => {
          pointerInteractingRef.current = false;
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm flex items-center justify-between gap-2 transition cursor-pointer focus:outline-none ${
          isOpen
            ? 'border-[#2c2c54] ring-2 ring-[#2c2c54]/15'
            : 'border-[#dcd7f3] hover:border-[#b7adeb] focus-visible:border-[#2c2c54] focus-visible:ring-2 focus-visible:ring-[#2c2c54]/15'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <span
          className={`truncate ${selectedOption ? 'text-[#2c2c54] font-medium' : 'text-[#8b84a8]'}`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <HiOutlineChevronDown
          className={`h-4 w-4 shrink-0 text-[#8b84a8] transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#2c2c54]' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-[#eceaf6] bg-white shadow-2xl overflow-hidden"
        >
          <div className="p-2 border-b border-[#f0eef9] bg-[#faf9ff]">
            <div className="relative flex items-center">
              <HiOutlineSearch className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8b84a8]" />
              <input
                ref={searchRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setHighlightedIdx(0);
                }}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-[#dcd7f3] bg-white py-1.5 pl-8 pr-7 text-xs text-[#2c2c54] placeholder:text-[#8b84a8] focus:border-[#2c2c54] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 p-0.5 text-[#8b84a8] hover:text-[#2c2c54] cursor-pointer"
                  aria-label="Clear state search"
                >
                  <HiOutlineX className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#8b84a8]">
                No states match your search
              </p>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === String(value);
                const isHighlighted = idx === highlightedIdx;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={-1}
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#f2f0fa] font-semibold text-[#2c2c54]'
                        : isHighlighted
                          ? 'bg-[#f4f2ff] text-[#2c2c54]'
                          : 'text-[#5a527a] hover:bg-[#faf9ff] hover:text-[#2c2c54]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <HiCheck className="h-3.5 w-3.5 shrink-0 text-[#2c2c54]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
