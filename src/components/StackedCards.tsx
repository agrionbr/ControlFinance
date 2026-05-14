import { useState } from "react";
import { Eye, EyeOff, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { maskMoney } from "@/lib/format";

type Props = {
  balance: number;
  income: number;
  expense: number;
  savings: number;
  hideBalance: boolean;
  onToggleHide: () => void;
};

export function StackedCards({ balance, income, expense, savings, hideBalance, onToggleHide }: Props) {
  const [front, setFront] = useState<"balance" | "savings">("balance");

  return (
    <div className="relative h-[230px] sm:h-[250px]" style={{ perspective: "1200px" }}>
      {/* Savings card */}
      <button
        type="button"
        onClick={() => setFront("savings")}
        className={cn(
          "absolute inset-x-0 rounded-3xl p-5 sm:p-6 text-left transition-all duration-500 ease-out glass shadow-[var(--shadow-float)]",
          front === "savings"
            ? "top-0 z-20 scale-100 opacity-100"
            : "top-7 z-10 scale-[0.94] opacity-90"
        )}
        style={{ background: "var(--gradient-savings)" }}
      >
        <div className="flex items-center justify-between text-white/90">
          <span className="text-xs uppercase tracking-widest">Cofrinho</span>
          <span className="text-[10px] opacity-80">Reserva</span>
        </div>
        <div className="mt-3 text-white">
          <div className="text-3xl sm:text-4xl font-semibold num-tabular">
            {maskMoney(savings, hideBalance)}
          </div>
          <div className="text-xs mt-1 opacity-80">Investido / emergência</div>
        </div>
      </button>

      {/* Balance card */}
      <button
        type="button"
        onClick={() => setFront("balance")}
        className={cn(
          "absolute inset-x-0 rounded-3xl p-5 sm:p-6 text-left transition-all duration-500 ease-out shadow-[var(--shadow-float)]",
          front === "balance"
            ? "top-0 z-20 scale-100 opacity-100"
            : "top-7 z-10 scale-[0.94] opacity-90"
        )}
        style={{ background: "var(--gradient-balance)" }}
      >
        <div className="flex items-center justify-between text-primary-foreground/80">
          <span className="text-xs uppercase tracking-widest">Saldo disponível</span>
          <span
            role="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleHide();
            }}
            className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
          >
            {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </span>
        </div>
        <div className="mt-3 text-primary-foreground">
          <div className="text-3xl sm:text-4xl font-semibold num-tabular">
            {maskMoney(balance, hideBalance)}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-primary-foreground/90">
          <div className="flex items-center gap-2 text-xs">
            <ArrowUpRight className="w-3.5 h-3.5 text-income" />
            <div>
              <div className="opacity-70">Entradas</div>
              <div className="num-tabular font-medium text-sm">{maskMoney(income, hideBalance)}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <ArrowDownRight className="w-3.5 h-3.5 text-expense" />
            <div>
              <div className="opacity-70">Saídas</div>
              <div className="num-tabular font-medium text-sm">{maskMoney(expense, hideBalance)}</div>
            </div>
          </div>
        </div>
      </button>
    </div>
  );
}
