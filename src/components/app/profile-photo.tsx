"use client";

import { LoaderCircle } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ApiError, api, errorMessage } from "@/lib/app/client";
import type { User } from "@/lib/app/types";
import { Avatar } from "./picture";

const SIZE = 512;

/** Crops to a centred square and shrinks it, so any phone photo is small enough to upload. */
async function squareJpeg(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  canvas.getContext("2d")!.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  image.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("empty"))), "image/jpeg", 0.88));
}

export function ProfilePhoto({ user, onChanged }: { user: User; onChanged: () => Promise<unknown> }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await work();
      await onChanged();
    } catch (e) {
      setError(e instanceof ApiError && e.status !== 500 ? errorMessage(e) : "Your photo couldn't be saved. Try again, or use a different picture.");
    } finally {
      setBusy(false);
    }
  };

  const upload = async (file: File) => {
    const photo = await squareJpeg(file);
    const { data } = await api<{ data: { uploadUrl: string; publicUrl: string; s3Key: string } }>("/profile/presign", {
      method: "POST",
      body: { filename: `avatar-${Date.now()}.jpg`, mimeType: "image/jpeg", fileSizeBytes: photo.size },
    });
    const put = await fetch(data.uploadUrl, { method: "PUT", headers: { "Content-Type": "image/jpeg" }, body: photo });
    if (!put.ok) throw new Error("upload failed");
    await api("/profile/avatar", { method: "PATCH", body: { avatarUrl: data.publicUrl, s3Key: data.s3Key } });
  };

  return (
    <div className="flex flex-wrap items-center gap-5">
      <Avatar name={user.name || user.email} src={user.avatarUrl} className="size-20 text-3xl" />
      <div className="space-y-2">
        <p className="font-display text-xl font-semibold">{user.name}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="h-10 rounded-xl px-4" disabled={busy} onClick={() => input.current?.click()}>
            {busy && <LoaderCircle className="animate-spin" aria-hidden />}
            {user.avatarUrl ? "Change photo" : "Add a photo"}
          </Button>
          {user.avatarUrl && (
            <Button variant="ghost" className="h-10 rounded-xl px-4" disabled={busy} onClick={() => void run(() => api("/profile/avatar", { method: "DELETE" }))}>Remove photo</Button>
          )}
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Profile photo"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void run(() => upload(file));
        }}
      />
    </div>
  );
}
