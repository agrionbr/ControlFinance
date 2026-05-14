import { ReactNode, useRef, useState } from "react";
import { Eye, EyeOff, ArrowUpRight, ArrowDownRight, PiggyBank, Plus, Wallet } from "lucide-react";
import { maskMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  balance: number;
  income: number;
  expense: number;
  savings: number;
  hideBalance: boolean;
  onToggleHide: () => void;
  onOpenSavings: () => void;
  calendar?: ReactNode;
};

export function SmartCard({
  balance, income, expense, savings, hideBalance, onToggleHide, onOpenSavings, calendar,
}: Props) {
  const [front, setFront] = useState<"balance" | "savings">("balance");
  const isBalance = front === "balance";
  const dragStart = useRef<{ x: number; y: number } | null>(null);

  const tryFlip = (dx: number, dy: number) => {
    if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      setFront(dy < 0 ? "savings" : "balance");
    } else if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      setFront((f) => (f === "balance" ? "savings" : "balance"));
    }
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    dragStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!dragStart.current) return;
    const t = e.touches[0];
    const dx = t.clientX - dragStart.current.x;
    const dy = t.clientY - dragStart.current.y;
    if (Math.abs(dy) > 8 || Math.abs(dx) > 8) {
      // Block page scroll once a gesture is detected
      if (e.cancelable) e.preventDefault();
    }
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!dragStart.current) return;
    const t = e.changedTouches[0];
    tryFlip(t.clientX - dragStart.current.x, t.clientY - dragStart.current.y);
    dragStart.current = null;
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    dragStart.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || !dragStart.current) return;
    tryFlip(e.clientX - dragStart.current.x, e.clientY - dragStart.current.y);
    dragStart.current = null;
  };

  return (
    <div
      className="relative select-none cursor-grab active:cursor-grabbing overscroll-contain"
      style={{ perspective: "1200px", touchAction: "none" }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      {/* Back card (peeking) */}
      <div
        aria-hidden
        className={cn(
          "absolute left-3 right-3 -top-2 h-14 rounded-2xl text-primary-foreground shadow-[var(--shadow-float)] pointer-events-none",
          "transition-all duration-500 ease-out z-0 flex items-center justify-between px-4"
        )}
        style={{
          background: isBalance ? "var(--gradient-savings)" : "var(--gradient-balance)",
          transform: "scale(0.96)",
          opacity: 1,
        }}
      >
        <div className="flex items-center gap-2">
          {isBalance ? <PiggyBank className="w-3.5 h-3.5" /> : <Wallet className="w-3.5 h-3.5" />}
          <span className="text-[10px] uppercase tracking-widest opacity-80">
            {isBalance ? "Cofrinho" : "Saldo disponível"}
          </span>
        </div>
        <span className="num-tabular font-semibold text-[12px] opacity-90">
          {maskMoney(isBalance ? savings : balance, hideBalance)}
        </span>
      </div>

      {/* Front card */}
      <div
        className="relative rounded-2xl p-3.5 sm:p-4 text-primary-foreground overflow-hidden shadow-[var(--shadow-float)] transition-[background] duration-500 z-10 mt-6"
        style={{ background: isBalance ? "var(--gradient-balance)" : "var(--gradient-savings)" }}
      >
        <div className="flex items-center justify-between">
          <span className="text-[9px] uppercase tracking-[0.18em] opacity-70">
            {isBalance ? "Conjunto inteligente" : "Cofrinho"}
          </span>
          <button
            onClick={onToggleHide}
            className="p-1 rounded-full hover:bg-white/10 transition"
            aria-label="Mostrar/ocultar"
          >
            {hideBalance ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>

        {isBalance ? (
          <>
            <div className="mt-1.5">
              <div className="text-[10px] opacity-70">Saldo disponível</div>
              <div className="text-[26px] sm:text-3xl font-semibold num-tabular tracking-tight leading-tight">
                {maskMoney(balance, hideBalance)}
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2 text-[11px]">
                <div className="w-6 h-6 rounded-full bg-income/15 flex items-center justify-center">
                  <ArrowUpRight className="w-3 h-3 text-income" />
                </div>
                <div className="min-w-0">
                  <div className="opacity-60 text-[10px]">Entradas</div>
                  <div className="num-tabular font-medium text-[12px] truncate">{maskMoney(income, hideBalance)}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <div className="w-6 h-6 rounded-full bg-expense/15 flex items-center justify-center">
                  <ArrowDownRight className="w-3 h-3 text-expense" />
                </div>
                <div className="min-w-0">
                  <div className="opacity-60 text-[10px]">Saídas</div>
                  <div className="num-tabular font-medium text-[12px] truncate">{maskMoney(expense, hideBalance)}</div>
                </div>
              </div>
            </div>

            {calendar && (
              <div className="mt-3 pt-3 border-t border-white/15">
                {calendar}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mt-1.5 flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <PiggyBank className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] opacity-70">Reserva total</div>
                <div className="text-[26px] sm:text-3xl font-semibold num-tabular tracking-tight leading-tight">
                  {maskMoney(savings, hideBalance)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSavings}
              className="mt-3 w-full rounded-xl px-3 py-2 flex items-center justify-between text-left bg-white/10 hover:bg-white/15 transition"
            >
              <span className="text-[11px] opacity-90 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5" /> Gerenciar cofrinho
              </span>
              <Plus className="w-3.5 h-3.5 opacity-90" />
            </button>
          </>
        )}

        {/* Pagination dots */}
        <div className="mt-2.5 flex items-center justify-center gap-1.5">
          {(["balance", "savings"] as const).map((v) => (
            <span
              key={v}
              aria-hidden
              className={cn(
                "h-1 rounded-full transition-all",
                front === v ? "w-5 bg-white/90" : "w-1.5 bg-white/40"
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
