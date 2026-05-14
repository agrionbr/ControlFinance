import { useMemo, useState } from "react";
import { useCategories, useTransactions, Category } from "@/hooks/useFinance";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import { formatBRL } from "@/lib/format";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const KINDS: { value: Category["kind"]; label: string }[] = [
  { value: "fixa", label: "Despesa fixa" },
  { value: "variavel", label: "Despesa variável" },
  { value: "divida", label: "Dívida" },
  { value: "receita", label: "Receita" },
];

const PALETTE = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899"];

export function CategoriesTab() {
  const { user } = useAuth();
  const { data, refresh } = useCategories();
  const { data: txs } = useTransactions();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Category["kind"]>("variavel");

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    txs.filter((t) => t.type === "saida").forEach((t) => {
      const cat = data.find((c) => c.id === t.category_id);
      const key = cat?.name ?? "Sem categoria";
      map.set(key, (map.get(key) ?? 0) + Number(t.amount));
    });
    return Array.from(map, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [txs, data]);

  const total = chartData.reduce((s, x) => s + x.value, 0);

  const add = async () => {
    if (!user || !name.trim()) return toast.error("Informe um nome");
    const { error } = await supabase.from("categories").insert({
      user_id: user.id, name: name.trim(), kind,
    });
    if (error) return toast.error(error.message);
    setName("");
    toast.success("Categoria criada");
    refresh();
  };

  const del = async (id: string) => {
    await supabase.from("categories").delete().eq("id", id);
    refresh();
  };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">Despesas por categoria</div>
        {chartData.length === 0 ? (
          <p className="text-center text-xs text-muted-foreground py-8">Sem despesas para exibir.</p>
        ) : (
          <div className="flex items-center gap-4">
            <div className="w-36 h-36 shrink-0 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} dataKey="value" innerRadius={42} outerRadius={62} paddingAngle={2} stroke="none">
                    {chartData.map((_, i) => (
                      <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => formatBRL(v)}
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[9px] text-muted-foreground uppercase tracking-wider">Total</span>
                <span className="text-xs font-semibold num-tabular">{formatBRL(total)}</span>
              </div>
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              {chartData.slice(0, 6).map((d, i) => (
                <div key={d.name} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: PALETTE[i % PALETTE.length] }} />
                  <span className="flex-1 truncate">{d.name}</span>
                  <span className="num-tabular text-muted-foreground">{Math.round((d.value / total) * 100)}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card className="p-4 space-y-3">
        <div className="space-y-1.5">
          <Label className="text-xs">Nome</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Mercado" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Tipo</Label>
          <Select value={kind} onValueChange={(v) => setKind(v as Category["kind"])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {KINDS.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={add} className="w-full"><Plus className="w-4 h-4 mr-1" /> Adicionar</Button>
      </Card>

      {data.length > 0 && (
        <div className="rounded-2xl bg-card border border-border overflow-hidden">
          {data.map((c, i) => (
            <div key={c.id} className={`flex items-center px-4 py-2.5 ${i > 0 ? "border-t border-border" : ""}`}>
              <div className="flex-1">
                <div className="text-sm font-medium">{c.name}</div>
                <div className="text-[11px] text-muted-foreground capitalize">{c.kind}</div>
              </div>
              <button onClick={() => del(c.id)} className="p-1.5 rounded-md hover:bg-muted">
                <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
