import { supabase } from "@/integrations/supabase/client";

type QueuedOp =
  | { id: string; op: "insert"; table: string; payload: Record<string, unknown> }
  | { id: string; op: "update"; table: string; match: Record<string, unknown>; payload: Record<string, unknown> }
  | { id: string; op: "delete"; table: string; match: Record<string, unknown> };

const KEY = "control:offline-queue";

function read(): QueuedOp[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
function write(q: QueuedOp[]) {
  localStorage.setItem(KEY, JSON.stringify(q));
  window.dispatchEvent(new CustomEvent("offline-queue-change", { detail: q.length }));
}

export function pendingCount() {
  return read().length;
}

type OpInput =
  | { op: "insert"; table: string; payload: Record<string, unknown> }
  | { op: "update"; table: string; match: Record<string, unknown>; payload: Record<string, unknown> }
  | { op: "delete"; table: string; match: Record<string, unknown> };

export function enqueue(op: OpInput) {
  const q = read();
  q.push({ ...op, id: crypto.randomUUID() } as QueuedOp);
  write(q);
}

let flushing = false;
export async function flush(): Promise<number> {
  if (flushing || !navigator.onLine) return 0;
  flushing = true;
  let q = read();
  let done = 0;
  while (q.length > 0) {
    const item = q[0];
    try {
      let res;
      if (item.op === "insert") res = await supabase.from(item.table as never).insert(item.payload as never);
      else if (item.op === "update")
        res = await supabase.from(item.table as never).update(item.payload as never).match(item.match as never);
      else res = await supabase.from(item.table as never).delete().match(item.match as never);
      if (res.error) throw res.error;
      q = q.slice(1);
      write(q);
      done++;
    } catch {
      // stop on first failure (network or otherwise) and retry later
      break;
    }
  }
  flushing = false;
  return done;
}

export function initOfflineSync() {
  window.addEventListener("online", () => { void flush(); });
  // attempt initial flush
  setTimeout(() => { void flush(); }, 1000);
}
