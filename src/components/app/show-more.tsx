"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Shows the first `step` items, with a button for the next lot. */
export function ShowMore<T>({ items, step = 20, noun, children }: { items: T[]; step?: number; noun: string; children: (shown: T[]) => React.ReactNode }) {
  const [count, setCount] = useState(step);
  const left = items.length - count;
  return (
    <div className="space-y-3">
      {children(items.slice(0, count))}
      {left > 0 && (
        <Button variant="outline" className="h-11 rounded-xl px-5" onClick={() => setCount(count + step)}>
          Show {Math.min(left, step)} more {noun}
        </Button>
      )}
    </div>
  );
}
