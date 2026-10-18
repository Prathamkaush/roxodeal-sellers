"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
export function DetailDialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="rx-detail-dialog"
      aria-labelledby="seller-detail-title"
      onClose={onClose}
      onCancel={onClose}
    >
      <header>
        <h2 id="seller-detail-title">{title}</h2>
        <button
          autoFocus
          className="rx-icon-button"
          aria-label="Close details"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </header>
      <div className="rx-dialog-body">{children}</div>
    </dialog>
  );
}
