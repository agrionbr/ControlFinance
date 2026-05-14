import { useMemo, useState } from "react";
import { useFixedExpenses, useCategories, useTransactions } from "@/hooks/useFinance";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CalendarClock, Trash2, Plus, ArrowDownRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatBRL } from "@/lib/format";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

export function FixedExpensesTab() {
  const { user } = useAuth();
  const { data, refresh } = useFixedExpenses();
  const { data: cats } = useCategories();
  const { data: txs } = useTransactions();
  const [open, setOpen] = useState(false);
  const [onlyFixed, setOnlyFixed] = useState(true);
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [day, setDay] = useState("5");
  const [catId, setCatId] = useState("none");

  const variableTxs = useMemo(
    () => txs.filter((t) => t.type === "saida" && t.category_kind !== "fixa").slice(0, 30),
    [txs]
  );

  const grouped = useMemo(() => {
    const g: Record<string, typeof data> = {};
    [...data].sort((a, b) => a.due_day - b.due_day).forEach((f) => {
      const k = String(f.due_day);
      (g[k] = g[k] || []).push(f);
    });
    return g;
  }, [data]);

  const add = async () => {
    if (!user || !desc.trim() || !amount) return toast.error("Preencha os dados");
    const num = parseFloat(amount.replace(",", "."));
    const d = parseInt(day);
    if (!num || d < 1 || d > 31) return toast.error("Valores inválidos");
    const { error } = await supabase.from("fixed_expenses").insert({
      user_id: user.id, description: desc.trim(), amount: num, due_day: d,
      category_id: catId === "none" ? null : catId,
    });
    if (error) return toast.error(error.message);
    setDesc(""); setAmount(""); setDay("5"); setCatId("none");
    setOpen(false);
    toast.success("Despesa fixa criada");
    refresh();
  };

  const del = async (id: string) => {
    await supabase.from("fixed_expenses").delete().eq("id", id);
    refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-muted-foreground select-none">
          <Switch checked={onlyFixed} onCheckedChange={setOnlyFixed} />
          Apenas fixas
        </label>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline"><Plus className="w-3.5 h-3.5 mr-1" /> Nova fixa</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Nova despesa fixa</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Descrição</Label>
                <Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ex: Aluguel" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Valor</Label>
                  <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Dia venc.</Label>
                  <Input inputMode="numeric" value={day} onChange={(e) => setDay(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Categoria</Label>
                <Select value={catId} onValueChange={setCatId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem categoria</SelectItem>
                    {cats.filter((c) => c.kind === "fixa").map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={add} className="w-full">Adicionar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {data.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">
          Nenhuma despesa fixa. Toque em <span className="font-medium">+ Nova fixa</span>.
        </div>
      ) : (
        <div className="space-y-5">
          {Object.entries(grouped).map(([dueDay, items]) => (
            <div key={dueDay}>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2 px-1">
                Dia {dueDay}
              </div>
              <div className="rounded-2xl bg-card border border-border overflow-hidden">
                {items.map((f, i) => (
                  <div key={f.id} className={`flex items-center gap-3 px-4 py-3 group ${i > 0 ? "border-t border-border" : ""}`}>
                    <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center shrink-0">
                      <CalendarClock className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate">{f.description}</div>
                      <div className="text-[11px] text-muted-foreground">Vence todo dia {f.due_day}</div>
                    </div>
                    <div className="text-sm font-semibold num-tabular">{formatBRL(Number(f.amount))}</div>
                    <button onClick={() => del(f.id)} className="opacity-0 group-hover:opacity-100 transition p-1.5 rounded-md hover:bg-muted ml-2">
                      <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {!onlyFixed && variableTxs.length > 0 && (
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2 px-1 mt-4">
            Movimentações variáveis
          </div>
          <div className="rounded-2xl bg-card border border-border overflow-hidden max-h-[40vh] overflow-y-auto">
            {variableTxs.map((t, i) => (
              <div key={t.id} className={`flex items-center gap-3 px-4 py-2.5 ${i > 0 ? "border-t border-border" : ""}`}>
                <div className="w-8 h-8 rounded-full bg-expense/10 text-expense flex items-center justify-center shrink-0">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{t.description}</div>
                  <div className="text-[10px] text-muted-foreground">
                    {format(parseISO(t.date), "d MMM", { locale: ptBR })}
                  </div>
                </div>
                <div className="text-sm font-semibold num-tabular">−{formatBRL(Number(t.amount))}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
