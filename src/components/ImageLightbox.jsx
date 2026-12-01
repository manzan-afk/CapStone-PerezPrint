import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import "./ImageLightbox.css";

// A thumbnail (children) that opens the full image in an on-screen popup instead of a new tab.
export default function ImageLightbox({ src, alt, title, className, children }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={`lightbox-trigger ${className || ""}`.trim()}
        title={title}
        onClick={() => setOpen(true)}
      >
        {children}
      </button>

      {open &&
        createPortal(
          <div
            className="lightbox-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            onClick={() => setOpen(false)}
          >
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setOpen(false)}
              aria-label="Close image"
            >
              ✕
            </button>
            <img
              className="lightbox-image"
              src={src}
              alt={alt}
              onClick={(event) => event.stopPropagation()}
            />
          </div>,
          document.body
        )}
    </>
  );
}
