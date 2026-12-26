"use client";

import { useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Confirm } from "@/components/app/confirm";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { Section, cardClass } from "@/components/app/page";
import { PasswordRules, isStrongPassword } from "@/components/app/password-rules";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

/** Changing the password and logging out of every device. Both end this session too. */
export function Security() {
  const { signOut } = useAuth();
  const [dialog, setDialog] = useState<"password" | "logout" | null>(null);
  // The session is already gone on the backend, so this only clears it here.
  const leave = () => void signOut().catch(() => window.location.reload());
  return (
    <Section title="Security">
      <div className={cn(cardClass, "flex flex-wrap gap-3")}>
        <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setDialog("password")}>Change password</Button>
        <Button variant="outline" className="h-11 rounded-xl px-4" onClick={() => setDialog("logout")}>Log out of every device</Button>
      </div>
      <Modal open={dialog === "password"} onClose={() => setDialog(null)} title="Change password" description="You'll be logged out on every device, this one too. Then log in with the new password.">
        <PasswordForm onDone={leave} />
      </Modal>
      <Confirm
        open={dialog === "logout"}
        onClose={() => setDialog(null)}
        title="Log out of every device?"
        description="This device is logged out now. Others follow within 15 minutes."
        action="Log out everywhere"
        run={() => api("/auth/logout-all", { method: "POST" })}
        onDone={leave}
      />
    </Section>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [again, setAgain] = useState("");
  const { pending, error, send } = useSend();
  const differs = !!again && again !== newPassword;
  return (
    <form className="space-y-5" onSubmit={send(() => api("/auth/change-password", { method: "POST", body: { currentPassword, newPassword } }), onDone)}>
      <TextField label="Current password" type="password" autoComplete="current-password" required value={currentPassword} onChange={(e) => setCurrent(e.target.value)} />
      <TextField label="New password" type="password" autoComplete="new-password" required value={newPassword} onChange={(e) => setNew(e.target.value)} />
      <PasswordRules password={newPassword} />
      <TextField label="Repeat new password" type="password" autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)} error={differs ? "This doesn't match the password above." : undefined} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!currentPassword || !isStrongPassword(newPassword) || again !== newPassword}>Change password</SubmitButton>
    </form>
  );
}
