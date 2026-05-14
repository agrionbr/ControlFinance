import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Sparkles } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthProvider";
import { Category, Transaction } from "@/hooks/useFinance";
import { suggestCategory } from "@/lib/autoCategory";
import { enqueue, flush } from "@/lib/offlineQueue";
import { z } from "zod";

const schema = z.object({
  description: z.string().trim().min(1, "Descrição obrigatória").max(120),
  amount: z.number().positive("Valor deve ser positivo").max(99999999),
});

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  categories: Category[];
  editing?: Transaction | null;
  onSaved: () => void;
};

type RecurrenceKind = "fixa" | "variavel";

export function TransactionDialog({ open, onOpenChange, categories, editing, onSaved }: Props) {
  const { user } = useAuth();
  const [type, setType] = useState<"entrada" | "saida">("saida");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState<Date>(new Date());
  const [categoryId, setCategoryId] = useState<string>("none");
  const [recurrence, setRecurrence] = useState<RecurrenceKind>("variavel");
  const [busy, setBusy] = useState(false);
  const [autoApplied, setAutoApplied] = useState(false);

  useEffect(() => {
    if (open) {
      if (editing) {
        setType(editing.type);
        setAmount(String(editing.amount));
        setDescription(editing.description);
        setDate(parseISO(editing.date));
        setCategoryId(editing.category_id ?? "none");
        setRecurrence(editing.category_kind === "fixa" ? "fixa" : "variavel");
      } else {
        setType("saida");
        setAmount("");
        setDescription("");
        setDate(new Date());
        setCategoryId("none");
        setRecurrence("variavel");
        setAutoApplied(false);
      }
    }
  }, [open, editing]);

  // auto-suggest based on description (only when user hasn't manually picked)
  const suggested = useMemo(
    () => (description.trim().length > 2 ? suggestCategory(description, categories) : null),
    [description, categories]
  );

  useEffect(() => {
    if (!suggested || editing) return;
    if (categoryId === "none" || autoApplied) {
      setCategoryId(suggested.id);
      if (suggested.kind === "fixa" || suggested.kind === "variavel") setRecurrence(suggested.kind);
      setAutoApplied(true);
    }
  }, [suggested?.id]);

  const submit = async () => {
    if (!user) return;
    const num = parseFloat(amount.replace(",", "."));
    const parse = schema.safeParse({ description, amount: num });
    if (!parse.success) {
      toast.error(parse.error.errors[0].message);
      return;
    }
    setBusy(true);
    const cat = categories.find((c) => c.id === categoryId);
    // Recurrence overrides for expenses; receita keeps category kind
    let category_kind: Transaction["category_kind"] = cat?.kind ?? null;
    if (type === "saida") category_kind = recurrence;
    const payload = {
      user_id: user.id,
      amount: num,
      description: description.trim(),
      date: format(date, "yyyy-MM-dd"),
      type,
      category_id: categoryId === "none" ? null : categoryId,
      category_kind,
    };

    if (!navigator.onLine) {
      if (editing) enqueue({ op: "update", table: "transactions", match: { id: editing.id }, payload });
      else enqueue({ op: "insert", table: "transactions", payload });
      toast.success("Salvo offline. Será sincronizado ao reconectar.");
      setBusy(false);
      onSaved();
      onOpenChange(false);
      return;
    }

    const { error } = editing
      ? await supabase.from("transactions").update(payload).eq("id", editing.id)
      : await supabase.from("transactions").insert(payload);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(editing ? "Lançamento atualizado" : "Lançamento adicionado");
    void flush();
    onSaved();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar lançamento" : "Novo lançamento"}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2 mb-2">
          <Button
            type="button"
            variant={type === "saida" ? "default" : "outline"}
            onClick={() => setType("saida")}
            className={cn(type === "saida" && "bg-expense hover:bg-expense/90 text-expense-foreground")}
          >
            Saída
          </Button>
          <Button
            type="button"
            variant={type === "entrada" ? "default" : "outline"}
            onClick={() => setType("entrada")}
            className={cn(type === "entrada" && "bg-income hover:bg-income/90 text-income-foreground")}
          >
            Entrada
          </Button>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Valor (R$)</Label>
            <Input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Descrição</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: Mercado" />
          </div>

          {type === "saida" && (
            <div className="space-y-1.5">
              <Label>Tipo de despesa</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={recurrence === "fixa" ? "default" : "outline"}
                  onClick={() => setRecurrence("fixa")}
                >
                  Fixa
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={recurrence === "variavel" ? "default" : "outline"}
                  onClick={() => setRecurrence("variavel")}
                >
                  Variável
                </Button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Data</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="w-4 h-4 mr-2 opacity-60" />
                    {format(date, "dd/MM/yyyy")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => d && setDate(d)}
                    locale={ptBR}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select value={categoryId} onValueChange={(v) => { setCategoryId(v); setAutoApplied(false); }}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem categoria</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} <span className="text-muted-foreground text-xs ml-1">({c.kind})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {suggested && categoryId === suggested.id && autoApplied && (
                <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-savings" /> Sugerido: {suggested.name}
                </div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={busy}>{busy ? "Salvando…" : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
