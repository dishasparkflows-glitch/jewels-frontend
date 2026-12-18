import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import {
  HiOutlineCalendar,
  HiOutlineCheck,
  HiOutlineChevronDown,
  HiOutlineClock,
  HiOutlineMail,
  HiOutlineUser,
  HiOutlineX
} from 'react-icons/hi';
import { appointmentsAPI } from '../../../shared/api/services';
import PhoneInput from '../../../shared/components/PhoneInput';
import DatePicker from './DatePicker';
import { formatDateToISO } from '../../../shared/utils/date';

const TIME_SLOTS = [
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '06:00 PM'
];

const parseSlotStartTime = (slot) => {
  if (!slot) return null;
  const match = slot.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return null;
  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;
  return { hour, minute };
};

/**
 * Virtual appointment scheduling modal styled for frontend-b using frontend-b DatePicker.
 */
export default function VirtualAppointmentModal({ isOpen, onClose }) {
  const timeInputId = useId();
  const [loading, setLoading] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const [highlightedTimeIdx, setHighlightedTimeIdx] = useState(-1);
  const [countryCode, setCountryCode] = useState('+91');
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    appointmentDate: formatDateToISO(new Date()),
    preferredTime: ''
  });
  const timeBoxRef = useRef(null);
  const timePointerInteractingRef = useRef(false);

  const availableTimeSlots = useMemo(() => {
    const now = new Date();
    const todayStr = formatDateToISO(now);
    if (!formData.appointmentDate || formData.appointmentDate < todayStr)
      return [];
    if (formData.appointmentDate > todayStr) return TIME_SLOTS;

    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    return TIME_SLOTS.filter((slot) => {
      const start = parseSlotStartTime(slot);
      if (!start) return false;
      return (
        start.hour > currentHour ||
        (start.hour === currentHour && start.minute > currentMinute)
      );
    });
  }, [formData.appointmentDate]);

  useEffect(() => {
    if (
      formData.preferredTime &&
      !availableTimeSlots.includes(formData.preferredTime)
    ) {
      setFormData((prev) => ({ ...prev, preferredTime: '' }));
    }
  }, [availableTimeSlots, formData.preferredTime]);

  useEffect(() => {
    if (!isOpen) {
      setTimeOpen(false);
      setHighlightedTimeIdx(-1);
      return undefined;
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (timeOpen) {
          setTimeOpen(false);
          return;
        }
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, timeOpen]);

  useEffect(() => {
    if (!timeOpen) return undefined;
    const onPointerDown = (e) => {
      if (timeBoxRef.current && !timeBoxRef.current.contains(e.target)) {
        setTimeOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [timeOpen]);

  const openTimeMenu = () => {
    const currentIdx = availableTimeSlots.indexOf(formData.preferredTime);
    setHighlightedTimeIdx(
      currentIdx >= 0 ? currentIdx : availableTimeSlots.length > 0 ? 0 : -1
    );
    setTimeOpen(true);
  };

  const handleTimeKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!timeOpen) {
        openTimeMenu();
        return;
      }
      if (availableTimeSlots.length > 0) {
        setHighlightedTimeIdx((prev) => (prev + 1) % availableTimeSlots.length);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!timeOpen) {
        openTimeMenu();
        return;
      }
      if (availableTimeSlots.length > 0) {
        setHighlightedTimeIdx((prev) =>
          prev <= 0 ? availableTimeSlots.length - 1 : prev - 1
        );
      }
      return;
    }
    if (
      e.key === 'Enter' &&
      timeOpen &&
      highlightedTimeIdx >= 0 &&
      availableTimeSlots[highlightedTimeIdx]
    ) {
      e.preventDefault();
      setFormData((prev) => ({
        ...prev,
        preferredTime: availableTimeSlots[highlightedTimeIdx]
      }));
      setTimeOpen(false);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.fullName.trim()) {
      toast.error('Please enter your full name');
      return;
    }
    if (!formData.email.trim()) {
      toast.error('Please enter your email address');
      return;
    }
    if (!formData.phoneNumber.trim()) {
      toast.error('Please enter your phone number');
      return;
    }
    if (!formData.appointmentDate) {
      toast.error('Please select an appointment date');
      return;
    }
    if (!formData.preferredTime) {
      toast.error('Please select a preferred time slot');
      return;
    }

    try {
      setLoading(true);
      const rawPhone = formData.phoneNumber.trim().replace(/^\+\d+\s*/, '');
      const payload = {
        customer: {
          name: formData.fullName.trim(),
          email: formData.email.trim(),
          phone: {
            countryCode: countryCode.replace('+', ''),
            number: rawPhone
          }
        },
        appointment: {
          date: new Date(`${formData.appointmentDate}T00:00:00`),
          preferredTime: formData.preferredTime
        }
      };

      await appointmentsAPI.create(payload);
      toast.success(
        'Virtual appointment scheduled successfully! Our jewellery expert will contact you.'
      );
      onClose();
      setFormData({
        fullName: '',
        email: '',
        phoneNumber: '',
        appointmentDate: formatDateToISO(new Date()),
        preferredTime: ''
      });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Failed to schedule appointment. Please try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Schedule a virtual appointment"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto bg-[#140e33]/45 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative my-auto w-full max-w-[440px] rounded-2xl sm:rounded-3xl border border-[#eceaf6] bg-white p-4 sm:p-6 text-[#2c2c54] shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-3.5 right-3.5 rounded-full p-1.5 text-[#8b84a8] hover:bg-[#f4f2ff] hover:text-[#2c2c54] transition cursor-pointer"
        >
          <HiOutlineX className="h-5 w-5" />
        </button>

        {/* Calendar Icon Badge */}
        <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full border border-[#dcd7f3] bg-[#f2f0fa] text-[#2c2c54] shadow-2xs">
          <HiOutlineCalendar className="h-5 w-5" />
        </div>

        {/* Modal Heading */}
        <div className="text-center">
          <h3 className="fb-brand-font text-xl font-semibold tracking-tight text-[#2c2c54]">
            Book a Virtual Appointment
          </h3>
          <p className="mt-0.5 text-xs text-[#5a527a] leading-relaxed">
            Schedule your online consultation with our jewellery experts.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-semibold text-[#2c2c54] mb-1.5">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center h-11 rounded-xl border border-[#dcd7f3] bg-white px-3.5 focus-within:border-[#2c2c54] focus-within:ring-2 focus-within:ring-[#2c2c54]/15 transition">
              <HiOutlineUser className="h-4 w-4 text-[#2c2c54] mr-2.5 shrink-0" />
              <input
                type="text"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, fullName: e.target.value }))
                }
                required
                className="w-full bg-transparent text-sm text-[#2c2c54] placeholder:text-[#8b84a8] focus:outline-none"
              />
            </div>
          </div>

          {/* Email Address */}
          <div>
            <label className="block text-xs font-semibold text-[#2c2c54] mb-1.5">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center h-11 rounded-xl border border-[#dcd7f3] bg-white px-3.5 focus-within:border-[#2c2c54] focus-within:ring-2 focus-within:ring-[#2c2c54]/15 transition">
              <HiOutlineMail className="h-4 w-4 text-[#2c2c54] mr-2.5 shrink-0" />
              <input
                type="email"
                placeholder="Enter your email address"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
                required
                className="w-full bg-transparent text-sm text-[#2c2c54] placeholder:text-[#8b84a8] focus:outline-none"
              />
            </div>
          </div>

          {/* Phone Number */}
          <div>
            <label className="block text-xs font-semibold text-[#2c2c54] mb-1.5">
              Phone Number <span className="text-rose-500">*</span>
            </label>
            <PhoneInput
              variant="lavender"
              size="md"
              value={formData.phoneNumber}
              countryCode={countryCode}
              onChange={(val) =>
                setFormData((prev) => ({ ...prev, phoneNumber: val }))
              }
              onCountryCodeChange={setCountryCode}
              placeholder="98765 43210"
              required
              inputClassName="!text-sm !text-[#2c2c54]"
            />
          </div>

          {/* Date & Time Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DatePicker
              label="Date"
              required
              value={formData.appointmentDate}
              onChange={(dateStr) =>
                setFormData((prev) => ({ ...prev, appointmentDate: dateStr }))
              }
              minDate={new Date()}
              placeholder="Select Date"
            />

            {/* Time Slot Selector */}
            <div
              ref={timeBoxRef}
              onBlur={(e) => {
                if (
                  timeBoxRef.current &&
                  !timeBoxRef.current.contains(e.relatedTarget)
                ) {
                  timePointerInteractingRef.current = false;
                  setTimeOpen(false);
                }
              }}
              className="relative"
            >
              <label
                htmlFor={timeInputId}
                onPointerDown={() => {
                  timePointerInteractingRef.current = true;
                }}
                className="block text-xs font-semibold text-[#2c2c54] mb-1.5"
              >
                Time <span className="text-rose-500">*</span>
              </label>
              <button
                id={timeInputId}
                type="button"
                aria-expanded={timeOpen}
                aria-haspopup="listbox"
                onPointerDown={() => {
                  timePointerInteractingRef.current = true;
                }}
                onFocus={() => {
                  if (timePointerInteractingRef.current) return;
                  openTimeMenu();
                }}
                onClick={() => {
                  timePointerInteractingRef.current = false;
                  if (timeOpen) {
                    setTimeOpen(false);
                  } else {
                    openTimeMenu();
                  }
                }}
                onKeyDown={handleTimeKeyDown}
                className={`w-full h-11 px-3.5 rounded-xl border bg-white flex items-center justify-between gap-2 text-sm transition cursor-pointer focus:outline-none ${
                  timeOpen
                    ? 'border-[#2c2c54] ring-2 ring-[#2c2c54]/15'
                    : 'border-[#dcd7f3] hover:border-[#b7adeb] focus-visible:border-[#2c2c54] focus-visible:ring-2 focus-visible:ring-[#2c2c54]/15'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <HiOutlineClock className="w-4 h-4 shrink-0 text-[#2c2c54]" />
                  <span
                    className={`truncate ${
                      formData.preferredTime
                        ? 'text-[#2c2c54] font-medium'
                        : 'text-[#8b84a8]'
                    }`}
                  >
                    {formData.preferredTime || 'Select Time'}
                  </span>
                </span>
                <HiOutlineChevronDown
                  className={`w-4 h-4 shrink-0 text-[#8b84a8] transition-transform duration-200 ${
                    timeOpen ? 'rotate-180 text-[#2c2c54]' : ''
                  }`}
                />
              </button>

              {timeOpen && (
                <div
                  role="listbox"
                  onMouseDown={(e) => e.preventDefault()}
                  className="absolute right-0 bottom-full mb-2 z-50 w-full min-w-[180px] max-h-56 overflow-y-auto rounded-2xl border border-[#eceaf6] bg-white p-1.5 shadow-2xl"
                >
                  {availableTimeSlots.length === 0 ? (
                    <p className="px-3 py-2.5 text-center text-xs text-[#5a527a]">
                      No slots left for this date
                    </p>
                  ) : (
                    availableTimeSlots.map((slot, idx) => {
                      const active = formData.preferredTime === slot;
                      const highlighted = highlightedTimeIdx === idx;
                      return (
                        <button
                          key={slot}
                          type="button"
                          role="option"
                          aria-selected={active}
                          tabIndex={-1}
                          onMouseEnter={() => setHighlightedTimeIdx(idx)}
                          onClick={() => {
                            setFormData((prev) => ({
                              ...prev,
                              preferredTime: slot
                            }));
                            setTimeOpen(false);
                          }}
                          className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                            active
                              ? 'bg-[#f2f0fa] text-[#2c2c54] font-semibold'
                              : highlighted
                                ? 'bg-[#f1efff] text-[#2c2c54]'
                                : 'text-[#2c2c54] hover:bg-[#faf9ff]'
                          }`}
                        >
                          <span>{slot}</span>
                          {active && (
                            <HiOutlineCheck className="h-3.5 w-3.5 text-[#2c2c54]" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-5 h-11 rounded-full border border-[#dcd7f3] bg-white hover:bg-[#faf9ff] text-[#2c2c54] text-sm font-medium transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto sm:flex-1 shrink-0 h-11 rounded-full bg-[#2c2c54] hover:bg-[#342874] text-white text-sm font-semibold transition shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Scheduling...</span>
                </>
              ) : (
                'Schedule Appointment'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
