import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthProvider";
import { Saving } from "@/hooks/useFinance";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  saving: Saving | null;
  onSaved: () => void;
};

export function SavingsDialog({ open, onOpenChange, saving, onSaved }: Props) {
  const { user } = useAuth();
  const [delta, setDelta] = useState("");
  const [op, setOp] = useState<"add" | "remove">("add");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!user) return;
    const num = parseFloat(delta.replace(",", "."));
    if (!num || num <= 0) {
      toast.error("Informe um valor válido");
      return;
    }
    setBusy(true);
    try {
      let savingId = saving?.id;
      const currentAmount = Number(saving?.amount ?? 0);
      const newAmount = op === "add" ? currentAmount + num : Math.max(0, currentAmount - num);

      if (savingId) {
        await supabase.from("savings").update({ amount: newAmount, updated_at: new Date().toISOString() }).eq("id", savingId);
      } else {
        const { data } = await supabase
          .from("savings")
          .insert({ user_id: user.id, name: "Reserva", amount: newAmount })
          .select()
          .single();
        savingId = data?.id;
      }

      // also create a transaction so movement is tracked
      await supabase.from("transactions").insert({
        user_id: user.id,
        amount: num,
        description: op === "add" ? "Aporte no cofrinho" : "Resgate do cofrinho",
        date: new Date().toISOString().slice(0, 10),
        type: op === "add" ? "saida" : "entrada",
        is_savings: true,
      });

      toast.success(op === "add" ? "Valor guardado" : "Valor resgatado");
      onSaved();
      onOpenChange(false);
      setDelta("");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erro");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Cofrinho</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          <Button variant={op === "add" ? "default" : "outline"} onClick={() => setOp("add")}>
            Guardar
          </Button>
          <Button variant={op === "remove" ? "default" : "outline"} onClick={() => setOp("remove")}>
            Resgatar
          </Button>
        </div>
        <div className="space-y-1.5">
          <Label>Valor (R$)</Label>
          <Input inputMode="decimal" value={delta} onChange={(e) => setDelta(e.target.value)} placeholder="0,00" />
          <p className="text-xs text-muted-foreground">
            {op === "add"
              ? "Será criado um lançamento de saída para refletir a movimentação."
              : "Será criado um lançamento de entrada para refletir o resgate."}
          </p>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={busy}>{busy ? "Salvando…" : "Confirmar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
