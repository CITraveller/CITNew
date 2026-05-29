import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

function QuoteModal({ open, title, subtitle, onClose, children }) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="quote-modal-overlay"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="quote-modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="quote-modal-header">
          <div>
            <h2 id="quote-modal-title">{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="quote-modal-close"
            aria-label="Close quote form"
            onClick={onClose}
          >
            x
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

export default QuoteModal;
