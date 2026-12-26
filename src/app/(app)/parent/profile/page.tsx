"use client";

import { useState } from "react";
import { useAuth } from "@/components/app/auth-provider";
import { Notice, SubmitButton, TextField } from "@/components/app/form";
import { Modal } from "@/components/app/modal";
import { PageHeader, Section, cardClass } from "@/components/app/page";
import { LinkChildButton, LinkChildForm } from "@/components/app/parent/link-child";
import { NotificationSwitches } from "@/components/app/parent/notification-switches";
import { Avatar } from "@/components/app/picture";
import { ProfilePhoto } from "@/components/app/profile-photo";
import { Security } from "@/components/app/security";
import { ShareCode } from "@/components/app/share-code";
import { firstName } from "@/components/app/stats";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/app/client";
import { plural, shortDate } from "@/lib/app/format";
import { classAndSchool } from "@/lib/app/parent";
import type { Child, User } from "@/lib/app/types";
import { useSend } from "@/lib/app/use-send";
import { cn } from "@/lib/utils";

export default function ParentProfilePage() {
  const { user, reload } = useAuth();
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState<Child | null>(null);
  const [notice, setNotice] = useState("");
  if (!user) return null;
  const children = user.studentLinks?.map((l) => l.student) ?? [];

  return (
    <div className="space-y-9">
      <PageHeader title="Profile" />
      <div aria-live="polite">{notice && <Notice tone="success">{notice}</Notice>}</div>

      <div className={cn(cardClass, "space-y-6")}>
        <ProfilePhoto user={user} onChanged={reload} />
        <dl className="grid gap-4 border-t pt-5 sm:grid-cols-2">
          {[["Email", user.email], ["Phone", user.phone], ["Member since", user.createdAt && shortDate(user.createdAt)]].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-medium break-words">{value || "Not added"}</dd>
            </div>
          ))}
        </dl>
        <Button variant="outline" className="h-10 rounded-xl px-4" onClick={() => { setNotice(""); setEditing(true); }}>Edit details</Button>
      </div>

      <Section title="Your children" action={children.length > 0 && <LinkChildButton onLinked={() => setNotice("Child linked.")} />}>
        {children.length ? (
          <ul className="space-y-3">
            {children.map((c) => (
              <li key={c.id} className={cn(cardClass, "flex flex-wrap items-center justify-between gap-3")}>
                <div className="flex items-center gap-4">
                  <Avatar name={c.name} src={c.avatarUrl} />
                  <div>
                    <p className="font-medium">{c.name ?? "Your child"}</p>
                    <p className="text-sm text-muted-foreground">{classAndSchool(c)}</p>
                  </div>
                </div>
                <Button variant="ghost" className="h-10 rounded-xl px-4" aria-label={`Unlink ${c.name}`} onClick={() => { setNotice(""); setLeaving(c); }}>Unlink</Button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="max-w-md"><LinkChildForm onLinked={() => setNotice("Child linked.")} /></div>
        )}
      </Section>

      {user.referralCode && (
        <Section title="Invite other parents">
          <p className="text-muted-foreground">
            {user.referralCount ? `${plural(user.referralCount, "person", "people")} joined with your code.` : "Nobody has joined with your code yet."}
          </p>
          <div className="max-w-md">
            <ShareCode code={user.referralCode} message="I follow my child's BECE and WASSCE practice on StudyPal." />
          </div>
        </Section>
      )}

      <NotificationSwitches />

      <Security />

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit details">
        <EditForm user={user} onDone={() => { setEditing(false); setNotice("Your details are saved."); void reload(); }} />
      </Modal>
      <Modal
        open={!!leaving}
        onClose={() => setLeaving(null)}
        title={`Unlink ${firstName(leaving?.name) || "your child"}?`}
        description="You'll stop seeing their results here. To link again, they'll need to invite you again from their profile, with a new code."
      >
        {leaving && <UnlinkForm child={leaving} onDone={() => { setNotice(`${leaving.name ?? "Your child"} is unlinked.`); setLeaving(null); void reload(); }} />}
      </Modal>
    </div>
  );
}

function EditForm({ user, onDone }: { user: User; onDone: () => void }) {
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const { pending, error, send } = useSend();
  return (
    <form className="space-y-5" onSubmit={send(() => api("/parent/profile", { method: "PUT", body: { name: name.trim(), phone: phone.trim() } }), onDone)}>
      <TextField label="Full name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      <TextField label="Phone number" type="tel" required autoComplete="tel" hint="Texts about your children's test results go to this number." value={phone} onChange={(e) => setPhone(e.target.value)} />
      {error && <Notice>{error}</Notice>}
      <SubmitButton pending={pending} disabled={!name.trim() || !phone.trim()}>Save details</SubmitButton>
    </form>
  );
}

function UnlinkForm({ child, onDone }: { child: Child; onDone: () => void }) {
  const { pending, error, send } = useSend();
  return (
    <div className="space-y-4">
      {error && <Notice>{error}</Notice>}
      <SubmitButton type="button" variant="destructive" className="hover:bg-destructive/20" pending={pending} onClick={() => void send(() => api(`/auth/unlink-child/${child.id}`, { method: "DELETE" }), onDone)()}>
        Unlink
      </SubmitButton>
    </div>
  );
}
