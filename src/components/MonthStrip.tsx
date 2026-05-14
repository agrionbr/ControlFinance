import { useMemo, useRef, useEffect, useState } from "react";
import { Transaction } from "@/hooks/useFinance";
import { Flame, ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  transactions: Transaction[];
  selectedDate?: string | null; // YYYY-MM-DD
  onSelectDate?: (date: string | null) => void;
  inline?: boolean;
};

const pad = (n: number) => n.toString().padStart(2, "0");
const toKey = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

export function MonthStrip({ transactions, selectedDate = null, onSelectDate, inline = false }: Props) {
  const today = new Date();
  const todayKey = toKey(today.getFullYear(), today.getMonth(), today.getDate());

  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const scrollRef = useRef<HTMLDivElement>(null);

  const { activity, streak, monthTotals } = useMemo(() => {
    const act = new Map<number, { in: number; out: number }>();
    let mIn = 0, mOut = 0;
    transactions.forEach((t) => {
      const d = new Date(t.date + "T00:00:00");
      if (d.getFullYear() !== view.y || d.getMonth() !== view.m) return;
      const day = d.getDate();
      const cur = act.get(day) ?? { in: 0, out: 0 };
      const v = Number(t.amount);
      if (t.type === "entrada") { cur.in += v; mIn += v; }
      else { cur.out += v; mOut += v; }
      act.set(day, cur);
    });

    let s = 0;
    for (let i = 0; i < 366; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const has = transactions.some((t) => t.date === key);
      if (has) s++;
      else if (i > 0) break;
      else break;
    }
    return { activity: act, streak: s, monthTotals: { in: mIn, out: mOut } };
  }, [transactions, view.y, view.m]);

  const isCurrentMonth = view.y === today.getFullYear() && view.m === today.getMonth();

  useEffect(() => {
    const target = selectedDate
      ? Number(selectedDate.slice(8, 10))
      : isCurrentMonth ? today.getDate() : 1;
    const el = scrollRef.current?.querySelector<HTMLElement>(`[data-day="${target}"]`);
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [view.y, view.m, selectedDate, isCurrentMonth]);

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const weekday = ["D", "S", "T", "Q", "Q", "S", "S"];

  const nav = (delta: number) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };
  const goToday = () => {
    setView({ y: today.getFullYear(), m: today.getMonth() });
    onSelectDate?.(null);
  };

  const monthLabel = new Date(view.y, view.m, 1)
    .toLocaleDateString("pt-BR", { month: "short", year: "2-digit" })
    .replace(".", "");

  return (
    <div className={cn(inline ? "" : "rounded-2xl bg-card border border-border p-3")}>
      <div className={cn("flex items-center justify-between mb-1.5", inline && "text-primary-foreground")}>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => nav(-1)}
            aria-label="Mês anterior"
            className={cn(
              "h-6 w-6 rounded-md flex items-center justify-center transition",
              inline ? "hover:bg-white/15 text-primary-foreground" : "hover:bg-muted text-foreground"
            )}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <div className={cn("text-[10px] uppercase tracking-wider font-medium px-1 capitalize", inline ? "opacity-90" : "text-muted-foreground")}>
            {monthLabel}
          </div>
          <button
            type="button"
            onClick={() => nav(1)}
            aria-label="Próximo mês"
            className={cn(
              "h-6 w-6 rounded-md flex items-center justify-center transition",
              inline ? "hover:bg-white/15 text-primary-foreground" : "hover:bg-muted text-foreground"
            )}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {streak > 0 && (
            <div className={cn("flex items-center gap-1 text-[10px] font-medium", inline ? "text-amber-300" : "text-amber-500")}>
              <Flame className={cn("w-3 h-3", inline ? "fill-amber-300" : "fill-amber-500")} />
              <span>{streak}</span>
            </div>
          )}
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={goToday}
              aria-label="Hoje"
              className={cn(
                "h-6 px-1.5 rounded-md flex items-center gap-1 text-[10px] font-medium transition",
                inline ? "bg-white/15 hover:bg-white/25 text-primary-foreground" : "bg-muted hover:bg-muted/70"
              )}
            >
              <CalendarDays className="w-3 h-3" />
              Hoje
            </button>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="flex gap-1 overflow-x-auto scroll-smooth pb-0.5 -mx-1 px-1 no-scrollbar">
        {days.map((d) => {
          const a = activity.get(d);
          const key = toKey(view.y, view.m, d);
          const isToday = key === todayKey;
          const isSelected = selectedDate === key;
          const date = new Date(view.y, view.m, d);
          return (
            <button
              key={d}
              type="button"
              data-day={d}
              onClick={() => onSelectDate?.(isSelected ? null : key)}
              className={cn(
                "shrink-0 w-8 rounded-lg flex flex-col items-center justify-center py-1 transition",
                inline
                  ? isSelected
                    ? "bg-white text-primary ring-2 ring-white/60 shadow-sm"
                    : isToday
                    ? "bg-white/25 text-primary-foreground ring-1 ring-white/40"
                    : "bg-white/10 text-primary-foreground hover:bg-white/20"
                  : isSelected
                  ? "bg-primary text-primary-foreground ring-2 ring-primary/40"
                  : isToday
                  ? "bg-primary/80 text-primary-foreground"
                  : "bg-muted/50 hover:bg-muted"
              )}
            >
              <div className="text-[8px] uppercase opacity-70">{weekday[date.getDay()]}</div>
              <div className="text-[12px] font-semibold num-tabular leading-tight">{d}</div>
              <div className="flex gap-0.5 h-1 mt-0.5 items-center">
                {a?.in ? <span className="w-1 h-1 rounded-full bg-income" /> : null}
                {a?.out ? <span className="w-1 h-1 rounded-full bg-expense" /> : null}
                {!a && <span className="w-1 h-1 rounded-full bg-transparent" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
