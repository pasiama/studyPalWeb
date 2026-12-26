"use client";

import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { useSend } from "@/lib/app/use-send";

export function LinkChildForm({ onLinked }: { onLinked?: () => void }) {
  const { reload } = useAuth();
  const [code, setCode] = useState("");
  const { pending, error, send } = useSend();
  const link = send(
    async () => {
      await api("/auth/link-child", { method: "POST", body: { inviteCode: code.trim().toUpperCase() } });
      await reload();
    },
    () => onLinked?.(),
  );
  return (
    <form onSubmit={link} className="space-y-4">
      <TextField
        label="Invite code"
        placeholder="PARENT-A1B2C3"
        hint="It's in the text you got when your child added you. If you can't find it, ask them to send it again from their profile."
        autoCapitalize="characters"
        autoComplete="off"
        required
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!code.trim()}>Link child</SubmitButton>
    </form>
  );
}

export function LinkChildButton({ onLinked }: { onLinked?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setOpen(true)}>
        <UserPlus aria-hidden /> Link another child
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Link another child">
        <LinkChildForm
          onLinked={() => {
            setOpen(false);
            onLinked?.();
          }}
        />
      </Modal>
    </>
  );
}

/** Shown in place of any page that needs a child to be linked first. */
export function NoChildren({ onLinked }: { onLinked?: () => void }) {
  return (
    <div className="max-w-md space-y-5 rounded-2xl border bg-card p-6">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-semibold">Link your child</h2>
        <p className="text-muted-foreground">You&apos;ll see their scores, the subjects they find hard and messages from their teachers.</p>
      </div>
      <LinkChildForm onLinked={onLinked} />
    </div>
  );
}
