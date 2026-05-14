import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthProvider";
import { Transaction } from "@/hooks/useFinance";
import { formatBRL } from "@/lib/format";
import { Download, FileText } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  transactions: Transaction[];
  income: number;
  expense: number;
  balance: number;
  onClosed: () => void;
};

export function CloseMonthDialog({ open, onOpenChange, transactions, income, expense, balance, onClosed }: Props) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);

  const exportCSV = () => {
    const rows = [
      ["Data", "Descrição", "Tipo", "Valor", "Categoria"],
      ...transactions.map((t) => [
        t.date,
        t.description.replace(/"/g, '""'),
        t.type,
        Number(t.amount).toFixed(2),
        t.category_kind ?? "",
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `control-${new Date().toISOString().slice(0, 7)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const close = async () => {
    if (!user) return;
    setBusy(true);
    const now = new Date();
    const { error } = await supabase.rpc("close_month", { p_month: now.getMonth() + 1, p_year: now.getFullYear() });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Mês finalizado e arquivado");
    onClosed();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Finalizar mês</DialogTitle>
          <DialogDescription>Resumo será arquivado e os lançamentos limpos. O cofrinho permanece.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Entradas</span>
            <span className="text-income num-tabular font-medium">{formatBRL(income)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Saídas</span>
            <span className="text-expense num-tabular font-medium">{formatBRL(expense)}</span>
          </div>
          <div className="flex justify-between text-base border-t border-border pt-3">
            <span className="font-medium">Saldo do mês</span>
            <span className="num-tabular font-semibold">{formatBRL(balance)}</span>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={exportCSV}>
              <Download className="w-4 h-4 mr-2" /> CSV
            </Button>
            <Button variant="outline" className="flex-1" onClick={() => window.print()}>
              <FileText className="w-4 h-4 mr-2" /> PDF
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={close} disabled={busy} className="bg-expense hover:bg-expense/90 text-expense-foreground">
            {busy ? "Finalizando…" : "Confirmar fechamento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
