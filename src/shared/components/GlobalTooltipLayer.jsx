import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

const TOOLTIP_COLORS = {
  'frontend-a': '#1c1917',
  'frontend-c': '#2c2c54'
};

const EDGE_PADDING = 10;

function promoteNativeTitle(el) {
  if (!el || typeof el.getAttribute !== 'function') return '';
  if (el.hasAttribute('title')) {
    const raw = (el.getAttribute('title') || '').trim();
    if (raw) {
      el.setAttribute('data-tooltip', raw);
    }
    el.removeAttribute('title');
  }
  return (el.getAttribute('data-tooltip') || '').trim();
}

export default function GlobalTooltipLayer({
  activeFrontendKey = 'frontend-a'
}) {
  const [tooltip, setTooltip] = useState(null);
  const triggerRef = useRef(null);
  const bgColor = TOOLTIP_COLORS[activeFrontendKey] || '#2c2c54';

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined')
      return undefined;

    const showForTarget = (trigger) => {
      if (!trigger || !trigger.isConnected) {
        triggerRef.current = null;
        setTooltip(null);
        return;
      }

      const text = promoteNativeTitle(trigger);
      if (!text || trigger.hasAttribute('data-no-tooltip')) {
        triggerRef.current = null;
        setTooltip(null);
        return;
      }

      const rect = trigger.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        triggerRef.current = null;
        setTooltip(null);
        return;
      }

      triggerRef.current = trigger;
      const placement = rect.top < 46 ? 'below' : 'above';
      const anchorX = rect.left + rect.width / 2;
      const maxX = Math.max(EDGE_PADDING, window.innerWidth - EDGE_PADDING);
      const clampedX = Math.min(maxX, Math.max(EDGE_PADDING, anchorX));

      setTooltip({
        text,
        placement,
        top: placement === 'below' ? rect.bottom + 8 : rect.top - 8,
        x: clampedX,
        anchorX
      });
    };

    const hide = () => {
      triggerRef.current = null;
      setTooltip(null);
    };

    const handlePointerOver = (e) => {
      if (e.pointerType === 'touch') return;
      const node =
        e.target?.nodeType === 1 ? e.target : e.target?.parentElement;
      const trigger = node?.closest?.('[title], [data-tooltip]');
      if (!trigger) {
        if (triggerRef.current) hide();
        return;
      }
      showForTarget(trigger);
    };

    const handlePointerOut = (e) => {
      const current = triggerRef.current;
      if (!current) return;
      const related = e.relatedTarget;
      if (related && current.contains(related)) return;
      const nextTrigger =
        related?.nodeType === 1
          ? related.closest?.('[title], [data-tooltip]')
          : null;
      if (nextTrigger && nextTrigger === current) return;
      hide();
    };

    const handleFocusIn = (e) => {
      const node = e.target?.nodeType === 1 ? e.target : null;
      if (!node || !node.matches?.(':focus-visible')) return;
      const trigger = node.closest?.('[title], [data-tooltip]');
      if (trigger) showForTarget(trigger);
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') hide();
    };

    document.addEventListener('pointerover', handlePointerOver, true);
    document.addEventListener('pointerout', handlePointerOut, true);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('focusout', hide, true);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide, true);

    return () => {
      document.removeEventListener('pointerover', handlePointerOver, true);
      document.removeEventListener('pointerout', handlePointerOut, true);
      document.removeEventListener('pointerdown', hide, true);
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('focusout', hide, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide, true);
    };
  }, []);

  if (!tooltip || typeof document === 'undefined') return null;

  // Keep pill cleanly within viewport even near left/right screen edges
  const estHalfWidth = Math.min(
    140,
    Math.max(40, tooltip.text.length * 3.4 + 14)
  );
  const minCenter = estHalfWidth + EDGE_PADDING;
  const maxCenter = Math.max(
    minCenter,
    window.innerWidth - estHalfWidth - EDGE_PADDING
  );
  const pillCenterX = Math.min(maxCenter, Math.max(minCenter, tooltip.x));
  const arrowOffset = Math.max(
    -estHalfWidth + 12,
    Math.min(estHalfWidth - 12, tooltip.anchorX - pillCenterX)
  );

  return createPortal(
    <div
      role="tooltip"
      className="fixed z-[999999] pointer-events-none select-none transition-opacity duration-100"
      style={{
        left: `${pillCenterX}px`,
        top: `${tooltip.top}px`,
        transform:
          tooltip.placement === 'below'
            ? 'translate(-50%, 0)'
            : 'translate(-50%, -100%)'
      }}
    >
      <div className="relative flex flex-col items-center">
        {tooltip.placement === 'below' && (
          <div
            className="w-0 h-0 border-x-[5px] border-x-transparent border-b-[5px]"
            style={{
              borderBottomColor: bgColor,
              transform: `translateX(${arrowOffset}px)`
            }}
          />
        )}

        <div
          className="text-white text-[11px] font-medium px-2.5 py-1 rounded-md shadow-lg whitespace-nowrap max-w-[280px] truncate tracking-[0.01em]"
          style={{ backgroundColor: bgColor }}
        >
          {tooltip.text}
        </div>

        {tooltip.placement === 'above' && (
          <div
            className="w-0 h-0 border-x-[5px] border-x-transparent border-t-[5px]"
            style={{
              borderTopColor: bgColor,
              transform: `translateX(${arrowOffset}px)`
            }}
          />
        )}
      </div>
    </div>,
    document.body
  );
}

GlobalTooltipLayer.propTypes = {
  activeFrontendKey: PropTypes.string
};
