"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal, useFormStatus } from "react-dom";
import { AlertTriangle, Loader2 } from "lucide-react";

/** Submit button that disables itself and shows a spinner while its form's server action runs. */
export function SubmitButton({
  children,
  pendingText,
  className = "btn-primary",
  disabled,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending || disabled} aria-busy={pending}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

/** Modal asking the user to confirm an action. Escape or the backdrop cancels. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  tone = "danger",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  tone?: "danger" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  useEffect(() => {
    onCancelRef.current = onCancel;
  });

  useEffect(() => {
    if (!open) return;
    // Focus Cancel: the safe choice is the default one
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancelRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  // Portal to <body>: an animated ancestor would otherwise become the containing block for "fixed"
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
      <button type="button" aria-label="Cancel" tabIndex={-1} className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-md animate-scale-in rounded-xl border border-line-strong bg-surface-raised p-6 shadow-2xl">
        <div className="flex items-start gap-4">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
              tone === "danger" ? "border-red-500/30 bg-red-500/10 text-red-300" : "border-brand-500/30 bg-brand-500/10 text-brand-300"
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-2">
            <h2 id="confirm-title" className="text-base font-semibold text-white">{title}</h2>
            <div className="text-sm leading-relaxed text-slate-400">{description}</div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
          <button type="button" onClick={onConfirm} className={tone === "danger" ? "btn bg-red-600 text-white hover:bg-red-500" : "btn-primary"}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Submit button for a server-action form that asks for confirmation first.
 * Place it inside the <form>; on confirm it submits that form.
 */
export function ConfirmSubmit({
  children,
  title,
  description,
  confirmLabel,
  className = "btn-danger",
  pendingText,
  tone = "danger",
}: {
  children: React.ReactNode;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  className?: string;
  pendingText?: string;
  tone?: "danger" | "primary";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const { pending } = useFormStatus();

  return (
    <>
      <button ref={ref} type="button" className={className} disabled={pending} aria-busy={pending} onClick={() => setOpen(true)}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {pending && pendingText ? pendingText : children}
      </button>
      <ConfirmDialog
        open={open}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        tone={tone}
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          ref.current?.form?.requestSubmit();
        }}
      />
    </>
  );
}
