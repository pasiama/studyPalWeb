"use client";

import { Notice, SubmitButton } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { useSend } from "@/lib/app/use-send";

/** Asks before something that can't be undone, then does it. */
export function Confirm({
  open,
  onClose,
  title,
  description,
  action,
  run,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  /** The button's words, naming what will happen. */
  action: string;
  run: () => Promise<unknown>;
  onDone: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description}>
      <Body action={action} run={run} onDone={onDone} />
    </Modal>
  );
}

// Its own component, so an error from last time is gone when the question is asked again.
function Body({ action, run, onDone }: { action: string; run: () => Promise<unknown>; onDone: () => void }) {
  const { pending, error, send } = useSend();
  return (
    <div className="space-y-4">
      {error && <Notice>{error}</Notice>}
      <SubmitButton type="button" variant="destructive" className="hover:bg-destructive/20" pending={pending} onClick={() => void send(run, onDone)()}>
        {action}
      </SubmitButton>
    </div>
  );
}
