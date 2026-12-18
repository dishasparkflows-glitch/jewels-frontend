import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import { createPortal } from 'react-dom';
import {
  HiOutlineCalendar,
  HiOutlineChevronDown,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineX
} from 'react-icons/hi';
import { formatDateToISO } from '../../../shared/utils/date';

const POPUP_MAX_WIDTH = 312;
const POPUP_ESTIMATED_HEIGHT = 336;
const VIEWPORT_MARGIN = 12;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
];
const WEEKDAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const formatDateDisplay = (dateStr) => {
  if (!dateStr) return '';
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return String(dateStr);
  return `${parsed.getDate()} ${SHORT_MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
};

function parseLocalDate(val) {
  if (!val) return null;
  if (val instanceof Date) {
    return Number.isNaN(val.getTime())
      ? null
      : new Date(val.getFullYear(), val.getMonth(), val.getDate());
  }
  const str = String(val).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return new Date(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3])
    );
  }
  const d = new Date(str);
  return Number.isNaN(d.getTime())
    ? null
    : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Reusable calendar DatePicker component styled for frontend-b.
 */
export default function DatePicker({
  value,
  onChange,
  label,
  placeholder = 'Select Date',
  required = false,
  disabled = false,
  minDate,
  maxDate,
  direction = 'auto',
  className = '',
  buttonClassName = '',
  popupClassName = '',
  id
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  const [isOpen, setIsOpen] = useState(false);
  const [popupStyle, setPopupStyle] = useState({});
  const [monthYearOpen, setMonthYearOpen] = useState(false);
  const [focusedDate, setFocusedDate] = useState(
    () => parseLocalDate(value) || parseLocalDate(minDate) || new Date()
  );

  const selectedDate = parseLocalDate(value);

  const [viewDate, setViewDate] = useState(() => {
    const base = parseLocalDate(value) || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const popupRef = useRef(null);
  const pointerInteractingRef = useRef(false);

  useEffect(() => {
    const parsed = parseLocalDate(value);
    if (parsed) {
      setViewDate(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
      setFocusedDate(parsed);
    }
  }, [value]);

  const updatePopupPosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 640;

    const popupWidth = isMobile
      ? Math.min(Math.max(rect.width, 280), vw - VIEWPORT_MARGIN * 2)
      : Math.min(POPUP_MAX_WIDTH, vw - VIEWPORT_MARGIN * 2);

    const left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(rect.left, vw - popupWidth - VIEWPORT_MARGIN)
    );

    const spaceBelow = vh - rect.bottom - VIEWPORT_MARGIN;
    const spaceAbove = rect.top - VIEWPORT_MARGIN;
    const shouldDropUp =
      direction === 'up' ||
      (direction !== 'down' &&
        spaceBelow < POPUP_ESTIMATED_HEIGHT &&
        spaceAbove > spaceBelow);

    if (shouldDropUp) {
      setPopupStyle({
        position: 'fixed',
        left,
        bottom: Math.max(VIEWPORT_MARGIN, vh - rect.top + 8),
        width: popupWidth,
        maxHeight: Math.max(220, spaceAbove - 8)
      });
    } else {
      setPopupStyle({
        position: 'fixed',
        left,
        top: Math.max(VIEWPORT_MARGIN, rect.bottom + 8),
        width: popupWidth,
        maxHeight: Math.max(220, spaceBelow - 8)
      });
    }
  }, [direction]);

  useLayoutEffect(() => {
    if (!isOpen) return undefined;
    updatePopupPosition();
    window.addEventListener('resize', updatePopupPosition);
    window.addEventListener('scroll', updatePopupPosition, true);
    return () => {
      window.removeEventListener('resize', updatePopupPosition);
      window.removeEventListener('scroll', updatePopupPosition, true);
    };
  }, [isOpen, updatePopupPosition]);

  const closePopup = useCallback(() => {
    setIsOpen(false);
    setMonthYearOpen(false);
  }, []);

  const openPopup = useCallback(() => {
    if (disabled) return;
    const base = parseLocalDate(value) || parseLocalDate(minDate) || new Date();
    const min = parseLocalDate(minDate);
    const max = parseLocalDate(maxDate);
    let initial = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    if (min && initial < min) initial = min;
    if (max && initial > max) initial = max;
    setFocusedDate(initial);
    setViewDate(new Date(initial.getFullYear(), initial.getMonth(), 1));
    setIsOpen(true);
  }, [disabled, value, minDate, maxDate]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointerDown = (e) => {
      const inTrigger = containerRef.current?.contains(e.target);
      const inPopup = popupRef.current?.contains(e.target);
      if (!inTrigger && !inPopup) {
        closePopup();
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        closePopup();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isOpen, closePopup]);

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstWeekday = new Date(currentYear, currentMonth, 1).getDay();
  const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

  const calendarCells = [];
  for (let i = firstWeekday - 1; i >= 0; i--) {
    calendarCells.push({
      day: daysInPrevMonth - i,
      month: currentMonth - 1,
      year: currentYear,
      isCurrentMonth: false
    });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push({
      day: d,
      month: currentMonth,
      year: currentYear,
      isCurrentMonth: true
    });
  }
  const trailingCount = 42 - calendarCells.length;
  for (let d = 1; d <= trailingCount; d++) {
    calendarCells.push({
      day: d,
      month: currentMonth + 1,
      year: currentYear,
      isCurrentMonth: false
    });
  }

  const isCellDisabled = (cell) => {
    const cellDate = new Date(cell.year, cell.month, cell.day);
    const min = parseLocalDate(minDate);
    if (min && cellDate < min) return true;
    const max = parseLocalDate(maxDate);
    if (max && cellDate > max) return true;
    return false;
  };

  const isCellSelected = (cell) => {
    if (!selectedDate) return false;
    const normalized = new Date(cell.year, cell.month, cell.day);
    return (
      selectedDate.getFullYear() === normalized.getFullYear() &&
      selectedDate.getMonth() === normalized.getMonth() &&
      selectedDate.getDate() === normalized.getDate()
    );
  };

  const isCellToday = (cell) => {
    const now = new Date();
    const normalized = new Date(cell.year, cell.month, cell.day);
    return (
      now.getFullYear() === normalized.getFullYear() &&
      now.getMonth() === normalized.getMonth() &&
      now.getDate() === normalized.getDate()
    );
  };

  const isCellFocused = (cell) => {
    if (!focusedDate) return false;
    const normalized = new Date(cell.year, cell.month, cell.day);
    return (
      focusedDate.getFullYear() === normalized.getFullYear() &&
      focusedDate.getMonth() === normalized.getMonth() &&
      focusedDate.getDate() === normalized.getDate()
    );
  };

  const handleSelectCell = (cell) => {
    if (isCellDisabled(cell)) return;
    const picked = new Date(cell.year, cell.month, cell.day);
    onChange?.(formatDateToISO(picked));
    closePopup();
  };

  const moveFocusedDate = (deltaDays) => {
    const base =
      focusedDate || selectedDate || parseLocalDate(minDate) || new Date();
    const candidate = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate() + deltaDays
    );
    const min = parseLocalDate(minDate);
    const max = parseLocalDate(maxDate);
    if (min && candidate < min) return;
    if (max && candidate > max) return;
    setFocusedDate(candidate);
    setViewDate(new Date(candidate.getFullYear(), candidate.getMonth(), 1));
  };

  const handleTriggerKeyDown = (e) => {
    if (disabled) return;
    const dayDeltas = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: 7,
      ArrowUp: -7
    };
    if (dayDeltas[e.key] !== undefined) {
      e.preventDefault();
      if (!isOpen) {
        openPopup();
        return;
      }
      setMonthYearOpen(false);
      moveFocusedDate(dayDeltas[e.key]);
      return;
    }
    if (e.key === 'Enter' && isOpen && focusedDate) {
      e.preventDefault();
      handleSelectCell({
        year: focusedDate.getFullYear(),
        month: focusedDate.getMonth(),
        day: focusedDate.getDate()
      });
    }
  };

  const handleSelectToday = () => {
    const today = new Date();
    const min = parseLocalDate(minDate);
    const max = parseLocalDate(maxDate);
    const todayLocal = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );
    if ((min && todayLocal < min) || (max && todayLocal > max)) return;
    onChange?.(formatDateToISO(todayLocal));
    closePopup();
  };

  const displayText = formatDateDisplay(value);

  return (
    <div
      ref={containerRef}
      onBlur={(e) => {
        const nextFocus = e.relatedTarget;
        const inTrigger = containerRef.current?.contains(nextFocus);
        const inPopup = popupRef.current?.contains(nextFocus);
        if (!inTrigger && !inPopup) {
          pointerInteractingRef.current = false;
          closePopup();
        }
      }}
      className={`relative w-full text-left ${className}`}
    >
      {label && (
        <label
          htmlFor={inputId}
          onPointerDown={() => {
            pointerInteractingRef.current = true;
          }}
          className="block text-xs font-semibold text-[#2c2c54] mb-1.5 select-none"
        >
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}

      <button
        ref={triggerRef}
        id={inputId}
        type="button"
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onPointerDown={() => {
          pointerInteractingRef.current = true;
        }}
        onFocus={() => {
          if (disabled || pointerInteractingRef.current) return;
          openPopup();
        }}
        onClick={() => {
          pointerInteractingRef.current = false;
          if (disabled) return;
          if (isOpen) {
            closePopup();
          } else {
            openPopup();
          }
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full h-11 px-3.5 rounded-xl border bg-white flex items-center justify-between gap-2 text-sm transition cursor-pointer focus:outline-none ${
          isOpen
            ? 'border-[#2c2c54] ring-2 ring-[#2c2c54]/15'
            : 'border-[#dcd7f3] hover:border-[#b7adeb] focus-visible:border-[#2c2c54] focus-visible:ring-2 focus-visible:ring-[#2c2c54]/15'
        } ${disabled ? 'opacity-50 cursor-not-allowed bg-[#faf9ff]' : ''} ${buttonClassName}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <HiOutlineCalendar className="w-4 h-4 shrink-0 text-[#2c2c54]" />
          <span
            className={`truncate ${
              displayText ? 'text-[#2c2c54] font-medium' : 'text-[#8b84a8]'
            }`}
          >
            {displayText || placeholder}
          </span>
        </span>

        <span className="flex items-center gap-1 shrink-0">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                pointerInteractingRef.current = false;
                onChange?.('');
              }}
              aria-label="Clear date"
              className="p-0.5 rounded-full text-[#8b84a8] hover:text-[#2c2c54] hover:bg-[#f4f2ff] transition cursor-pointer"
            >
              <HiOutlineX className="w-3.5 h-3.5" />
            </span>
          )}
          <HiOutlineChevronDown
            className={`w-4 h-4 text-[#8b84a8] transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-[#2c2c54]' : ''
            }`}
          />
        </span>
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="frontend-b">
            <div
              ref={popupRef}
              style={popupStyle}
              onMouseDown={(e) => e.preventDefault()}
              className={`z-[70] overflow-y-auto rounded-2xl border border-[#eceaf6] bg-white p-3.5 shadow-2xl select-none ${popupClassName}`}
            >
              {/* Calendar Header */}
              <div className="flex items-center justify-between mb-2.5">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() =>
                    setViewDate(new Date(currentYear, currentMonth - 1, 1))
                  }
                  aria-label="Previous month"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#5a527a] hover:bg-[#f4f2ff] hover:text-[#2c2c54] transition cursor-pointer"
                >
                  <HiOutlineChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setMonthYearOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs sm:text-sm font-semibold text-[#2c2c54] hover:bg-[#f4f2ff] transition cursor-pointer"
                >
                  <span>
                    {MONTH_NAMES[currentMonth]} {currentYear}
                  </span>
                  <HiOutlineChevronDown
                    className={`w-3.5 h-3.5 text-[#2c2c54] transition-transform ${
                      monthYearOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() =>
                    setViewDate(new Date(currentYear, currentMonth + 1, 1))
                  }
                  aria-label="Next month"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#5a527a] hover:bg-[#f4f2ff] hover:text-[#2c2c54] transition cursor-pointer"
                >
                  <HiOutlineChevronRight className="w-4 h-4" />
                </button>
              </div>

              {monthYearOpen ? (
                <div className="space-y-2.5 py-1">
                  <div className="flex items-center justify-between rounded-xl border border-[#eceaf6] bg-[#faf9ff] px-2.5 py-1.5">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        setViewDate(new Date(currentYear - 1, currentMonth, 1))
                      }
                      aria-label="Previous year"
                      className="rounded-lg p-1 text-[#5a527a] hover:bg-white hover:text-[#2c2c54] transition cursor-pointer"
                    >
                      <HiOutlineChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-bold text-[#2c2c54]">
                      {currentYear}
                    </span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        setViewDate(new Date(currentYear + 1, currentMonth, 1))
                      }
                      aria-label="Next year"
                      className="rounded-lg p-1 text-[#5a527a] hover:bg-white hover:text-[#2c2c54] transition cursor-pointer"
                    >
                      <HiOutlineChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {SHORT_MONTHS.map((labelMonth, idx) => {
                      const isActive = idx === currentMonth;
                      return (
                        <button
                          key={labelMonth}
                          type="button"
                          tabIndex={-1}
                          onClick={() => {
                            setViewDate(new Date(currentYear, idx, 1));
                            setMonthYearOpen(false);
                          }}
                          className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                            isActive
                              ? 'bg-[#2c2c54] text-white font-semibold'
                              : 'bg-[#faf9ff] text-[#2c2c54] hover:bg-[#f2f0fa]'
                          }`}
                        >
                          {labelMonth}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-7 gap-1 text-center mb-1">
                    {WEEKDAY_NAMES.map((dayName) => (
                      <span
                        key={dayName}
                        className="py-0.5 text-[10px] font-semibold text-[#8b84a8]"
                      >
                        {dayName}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center">
                    {calendarCells.map((cell, idx) => {
                      const isDisabled = isCellDisabled(cell);
                      const isSelected = isCellSelected(cell);
                      const isToday = isCellToday(cell);
                      const isHighlighted = !isDisabled && isCellFocused(cell);

                      return (
                        <button
                          key={`${cell.year}-${cell.month}-${cell.day}-${idx}`}
                          type="button"
                          tabIndex={-1}
                          disabled={isDisabled}
                          onClick={() => handleSelectCell(cell)}
                          className={`mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-xs transition ${
                            isDisabled
                              ? 'opacity-25 cursor-not-allowed text-[#8b84a8]'
                              : isSelected
                                ? 'bg-[#2c2c54] text-white font-bold shadow-xs cursor-pointer'
                                : !cell.isCurrentMonth
                                  ? 'text-[#b5afd0] hover:bg-[#f7f5ff] hover:text-[#5a527a] cursor-pointer'
                                  : isToday
                                    ? 'bg-[#f2f0fa] text-[#2c2c54] font-bold hover:bg-[#dcd7f3] cursor-pointer'
                                    : 'text-[#2c2c54] hover:bg-[#f4f2ff] cursor-pointer'
                          } ${isHighlighted && !isSelected ? 'ring-2 ring-[#2c2c54]/60' : ''}`}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Calendar Footer */}
              <div className="mt-3 pt-2.5 border-t border-[#eceaf6] flex items-center justify-between">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    onChange?.('');
                    closePopup();
                  }}
                  className="text-xs font-semibold text-[#2c2c54] hover:text-[#2c2c54] hover:underline cursor-pointer"
                >
                  Clear
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleSelectToday}
                    className="rounded-lg border border-[#dcd7f3] bg-[#faf9ff] px-2.5 py-1 text-xs font-medium text-[#2c2c54] hover:bg-[#f2f0fa] transition cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={closePopup}
                    className="rounded-lg border border-[#eceaf6] bg-white px-2.5 py-1 text-xs font-medium text-[#5a527a] hover:bg-[#f7f5ff] hover:text-[#2c2c54] transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
