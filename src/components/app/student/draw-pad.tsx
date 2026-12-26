"use client";

import { Eraser, ImagePlus, Pencil, Trash2, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const W = 1000;
const H = 700;

/** Paper for written maths and diagrams: draw, or add a photo of work done by hand. */
export function DrawPad({ value, onChange }: { value?: string; onChange: (png: string | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const history = useRef<ImageData[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [initial] = useState(value);
  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const [steps, setSteps] = useState(0);
  const [problem, setProblem] = useState("");

  const ctx = () => canvas.current!.getContext("2d", { willReadFrequently: true })!;

  const place = (src: string, onDone?: () => void) => {
    const img = new Image();
    img.onload = () => {
      if (!canvas.current) return;
      const k = Math.min(W / img.width, H / img.height, 1);
      ctx().drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
      onDone?.();
    };
    img.onerror = () => setProblem("That picture couldn't be opened. Try a JPG or PNG.");
    img.src = src;
  };

  useEffect(() => {
    const c = canvas.current!.getContext("2d", { willReadFrequently: true })!;
    c.fillStyle = "#fff";
    c.fillRect(0, 0, W, H);
    if (!initial) return;
    const img = new Image();
    img.onload = () => c.drawImage(img, 0, 0);
    img.src = initial;
  }, [initial]);

  const remember = () => {
    history.current = [...history.current.slice(-14), ctx().getImageData(0, 0, W, H)];
    setSteps(history.current.length);
  };
  const save = () => onChange(canvas.current!.toDataURL("image/png"));

  const at = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const line = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const c = ctx();
    c.lineCap = "round";
    c.strokeStyle = tool === "pen" ? "#020617" : "#fff";
    c.lineWidth = tool === "pen" ? 4 : 36;
    c.beginPath();
    c.moveTo(from.x, from.y);
    c.lineTo(to.x, to.y);
    c.stroke();
  };
  const finish = () => {
    if (!last.current) return;
    last.current = null;
    save();
  };

  const toolClass = "h-10 rounded-full px-4";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={tool === "pen" ? "default" : "outline"} aria-pressed={tool === "pen"} className={toolClass} onClick={() => setTool("pen")}>
          <Pencil aria-hidden /> Pen
        </Button>
        <Button type="button" variant={tool === "eraser" ? "default" : "outline"} aria-pressed={tool === "eraser"} className={toolClass} onClick={() => setTool("eraser")}>
          <Eraser aria-hidden /> Eraser
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!steps}
          className={toolClass}
          onClick={() => {
            const previous = history.current.pop();
            if (previous) ctx().putImageData(previous, 0, 0);
            setSteps(history.current.length);
            save();
          }}
        >
          <Undo2 aria-hidden /> Undo
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!value}
          className={toolClass}
          onClick={() => {
            remember();
            ctx().fillStyle = "#fff";
            ctx().fillRect(0, 0, W, H);
            onChange(null);
          }}
        >
          <Trash2 aria-hidden /> Clear
        </Button>
        <Button type="button" variant="outline" className={toolClass} onClick={() => file.current?.click()}>
          <ImagePlus aria-hidden /> Add a photo
        </Button>
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label="Photo of your work"
          onChange={(e) => {
            const picked = e.target.files?.[0];
            e.target.value = "";
            if (!picked) return;
            setProblem("");
            const url = URL.createObjectURL(picked);
            remember();
            place(url, () => {
              URL.revokeObjectURL(url);
              save();
            });
          }}
        />
      </div>
      <canvas
        ref={canvas}
        width={W}
        height={H}
        role="img"
        aria-label={value ? "Your drawing" : "Blank drawing area"}
        className={cn("w-full touch-none rounded-2xl border bg-white", tool === "pen" ? "cursor-crosshair" : "cursor-cell")}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          remember();
          last.current = at(e);
          line(last.current, last.current);
        }}
        onPointerMove={(e) => {
          if (!last.current) return;
          const to = at(e);
          line(last.current, to);
          last.current = to;
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
      />
      {problem ? (
        <p role="alert" className="text-sm text-destructive">{problem}</p>
      ) : (
        <p className="text-sm text-muted-foreground">Draw here, or work on paper and add a photo of it.</p>
      )}
    </div>
  );
}
