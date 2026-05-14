import { useRef, useState, TouchEvent } from "react";
import { ArrowDownRight, ArrowUpRight, Pencil, Trash2, RefreshCw } from "lucide-react";
import { Transaction, Category } from "@/hooks/useFinance";
import { formatBRL } from "@/lib/format";
import { format, parseISO, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

type Props = {
  transactions: Transaction[];
  categories: Category[];
  hideBalance: boolean;
  onEdit: (t: Transaction) => void;
  onDelete: (t: Transaction) => void;
  onRefresh?: () => Promise<void> | void;
};

function SwipeRow({
  t, categoryName, hideBalance, onEdit, onDelete, isFirst,
}: {
  t: Transaction; categoryName?: string; hideBalance: boolean;
  onEdit: (t: Transaction) => void; onDelete: (t: Transaction) => void; isFirst: boolean;
}) {
  const [dx, setDx] = useState(0);
  const startX = useRef<number | null>(null);
  const startY = useRef<number | null>(null);
  const locked = useRef<"x" | "y" | null>(null);

  const onStart = (e: TouchEvent) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
    locked.current = null;
  };
  const onMove = (e: TouchEvent) => {
    if (startX.current == null || startY.current == null) return;
    const dX = e.touches[0].clientX - startX.current;
    const dY = e.touches[0].clientY - startY.current;
    if (!locked.current) {
      if (Math.abs(dX) > 8 || Math.abs(dY) > 8) locked.current = Math.abs(dX) > Math.abs(dY) ? "x" : "y";
    }
    if (locked.current === "x") {
      e.preventDefault?.();
      setDx(Math.max(-110, Math.min(110, dX)));
    }
  };
  const onEnd = () => {
    if (dx <= -70) { onDelete(t); }
    else if (dx >= 70) { onEdit(t); }
    setDx(0);
    startX.current = null; startY.current = null; locked.current = null;
  };

  return (
    <div className={cn("relative overflow-hidden", !isFirst && "border-t border-border")}>
      {/* Action backgrounds */}
      <div className="absolute inset-0 flex items-center justify-between px-4 pointer-events-none">
        <div className={cn("flex items-center gap-1.5 text-savings transition-opacity", dx > 20 ? "opacity-100" : "opacity-0")}>
          <Pencil className="w-4 h-4" /> <span className="text-xs font-medium">Editar</span>
        </div>
        <div className={cn("flex items-center gap-1.5 text-expense transition-opacity ml-auto", dx < -20 ? "opacity-100" : "opacity-0")}>
          <span className="text-xs font-medium">Excluir</span> <Trash2 className="w-4 h-4" />
        </div>
      </div>

      <div
        className="flex items-center gap-3 px-4 py-3 group bg-card transition-transform"
        style={{ transform: `translateX(${dx}px)`, transitionDuration: dx === 0 ? "180ms" : "0ms" }}
        onTouchStart={onStart}
        onTouchMove={onMove}
        onTouchEnd={onEnd}
      >
        <div
          className={cn(
            "w-9 h-9 rounded-full flex items-center justify-center shrink-0",
            t.type === "entrada" ? "bg-income/10 text-income" : "bg-expense/10 text-expense"
          )}
        >
          {t.type === "entrada" ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium truncate">{t.description}</div>
          <div className="text-[11px] text-muted-foreground flex gap-2 items-center">
            {categoryName && <span>{categoryName}</span>}
            {t.is_savings && <span className="text-savings">• Cofrinho</span>}
            {t.category_kind === "divida" && <span className="text-expense">• Dívida</span>}
          </div>
        </div>
        <div className="text-right">
          <div
            className={cn(
              "text-sm font-semibold num-tabular",
              t.type === "entrada" ? "text-income" : "text-foreground"
            )}
          >
            {t.type === "entrada" ? "+" : "−"} {hideBalance ? "•••" : formatBRL(Number(t.amount))}
          </div>
        </div>
        <div className="opacity-0 group-hover:opacity-100 transition flex gap-1 ml-2">
          <button onClick={() => onEdit(t)} className="p-1.5 rounded-md hover:bg-muted">
            <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
          <button onClick={() => onDelete(t)} className="p-1.5 rounded-md hover:bg-muted">
            <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function Timeline({ transactions, categories, hideBalance, onEdit, onDelete, onRefresh }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);

  const onTouchStart = (e: TouchEvent) => {
    if ((containerRef.current?.scrollTop ?? 0) <= 0) startY.current = e.touches[0].clientY;
  };
  const onTouchMove = (e: TouchEvent) => {
    if (startY.current == null) return;
    const d = e.touches[0].clientY - startY.current;
    if (d > 0) setPull(Math.min(80, d * 0.6));
  };
  const onTouchEnd = async () => {
    if (pull > 50 && onRefresh) {
      setRefreshing(true);
      try { await onRefresh(); } finally { setRefreshing(false); }
    }
    setPull(0);
    startY.current = null;
  };

  if (transactions.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground text-sm">
        Sem lançamentos ainda. Toque em <span className="font-medium">+</span> para começar.
      </div>
    );
  }

  const groups: Record<string, Transaction[]> = {};
  transactions.forEach((t) => { (groups[t.date] = groups[t.date] || []).push(t); });
  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name;

  return (
    <div
      ref={containerRef}
      className="relative"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div
        className="flex items-center justify-center text-muted-foreground overflow-hidden transition-all"
        style={{ height: pull, opacity: pull / 60 }}
      >
        <RefreshCw className={cn("w-4 h-4", refreshing && "animate-spin")} />
      </div>
      <div className="space-y-5" style={{ transform: `translateY(${pull * 0.2}px)` }}>
        {Object.entries(groups).map(([date, items]) => (
          <div key={date}>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2 px-1">
              {isSameDay(parseISO(date), new Date())
                ? "Hoje"
                : format(parseISO(date), "EEE, d 'de' MMM", { locale: ptBR })}
            </div>
            <div className="rounded-2xl bg-card border border-border overflow-hidden">
              {items.map((t, i) => (
                <SwipeRow
                  key={t.id}
                  t={t}
                  categoryName={catName(t.category_id) ?? undefined}
                  hideBalance={hideBalance}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  isFirst={i === 0}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
