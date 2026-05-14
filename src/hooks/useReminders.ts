import { useEffect } from "react";
import { FixedExpense, Transaction } from "./useFinance";

const STORAGE_KEY = "control:reminders";

type State = {
  enabled: boolean;
  lastDailyAt?: string; // YYYY-MM-DD
  lastFixedAt?: string;
};

function read(): State {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return { enabled: false };
  }
}
function write(s: State) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

export function getRemindersEnabled() {
  return read().enabled === true;
}

export async function enableReminders(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  let perm = Notification.permission;
  if (perm === "default") perm = await Notification.requestPermission();
  const ok = perm === "granted";
  write({ ...read(), enabled: ok });
  return ok;
}

export function disableReminders() {
  write({ ...read(), enabled: false });
}

function notify(title: string, body: string) {
  try {
    new Notification(title, { body, icon: "/icon-192.png", badge: "/icon-192.png" });
  } catch {}
}

export function useReminders(transactions: Transaction[], fixedExpenses: FixedExpense[]) {
  useEffect(() => {
    if (!("Notification" in window)) return;
    const s = read();
    if (!s.enabled || Notification.permission !== "granted") return;

    const now = new Date();
    const today = now.toISOString().slice(0, 10);

    // Daily reminder if no transaction today and after 19:00
    if (s.lastDailyAt !== today && now.getHours() >= 19) {
      const hasToday = transactions.some((t) => t.date === today);
      if (!hasToday) {
        notify("Control", "Você ainda não registrou gastos hoje. Que tal lançar agora?");
        write({ ...s, lastDailyAt: today });
      }
    }

    // Fixed expenses due in next 3 days
    const fixedKey = `fixed:${today}`;
    if (s.lastFixedAt !== fixedKey) {
      const dom = now.getDate();
      const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const due = fixedExpenses.filter((f) => {
        if (!f.active) return false;
        const diff = (f.due_day - dom + last) % last;
        return diff > 0 && diff <= 3;
      });
      if (due.length > 0) {
        notify(
          "Despesas próximas",
          `${due.length} despesa(s) fixa(s) vencem em até 3 dias: ${due.slice(0, 3).map((d) => d.description).join(", ")}`
        );
        write({ ...s, lastFixedAt: fixedKey });
      }
    }
  }, [transactions, fixedExpenses]);
}
