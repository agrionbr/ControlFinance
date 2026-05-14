import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { MonthlyReport } from "@/hooks/useFinance";
import { formatBRL } from "@/lib/format";
import { Card } from "@/components/ui/card";

const MONTHS = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

export function HistoryTab() {
  const { user } = useAuth();
  const [reports, setReports] = useState<MonthlyReport[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("monthly_reports")
      .select("*")
      .order("year", { ascending: false })
      .order("month", { ascending: false })
      .then(({ data }) => setReports((data ?? []) as MonthlyReport[]));
  }, [user?.id]);

  if (reports.length === 0) {
    return <div className="text-center py-12 text-muted-foreground text-sm">Nenhum mês fechado ainda.</div>;
  }

  return (
    <div className="space-y-3">
      {reports.map((r) => (
        <Card key={r.id} className="p-4 flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">{MONTHS[r.month - 1]} / {r.year}</div>
            <div className="text-xs text-muted-foreground">
              <span className="text-income">+{formatBRL(Number(r.total_income))}</span>{" "}
              <span className="text-expense">−{formatBRL(Number(r.total_expense))}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Saldo final</div>
            <div className="num-tabular font-semibold">{formatBRL(Number(r.ending_balance))}</div>
          </div>
        </Card>
      ))}
    </div>
  );
}
