"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const popup = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          ref={popup}
          // Start in the first field when there is one, not on the Close button. On touch that would throw up the keyboard.
          initialFocus={(by) => (by !== "touch" && popup.current?.querySelector<HTMLElement>("input:not([type=radio], [type=file]), textarea")) || true}
          className="fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] space-y-5 overflow-y-auto rounded-t-3xl border bg-background p-6 shadow-lg outline-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-full sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <Dialog.Title className="font-display text-xl font-semibold">{title}</Dialog.Title>
              {description && <Dialog.Description className="text-muted-foreground">{description}</Dialog.Description>}
            </div>
            <Dialog.Close render={<Button variant="ghost" size="icon-lg" aria-label="Close" className="-mt-1 -mr-2 shrink-0" />}>
              <X aria-hidden />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
