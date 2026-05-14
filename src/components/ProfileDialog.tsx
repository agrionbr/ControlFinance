import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CheckCircle2, LogOut, Cloud, Bell } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { CloseMonthDialog } from "./CloseMonthDialog";
import { HistoryTab } from "./HistoryTab";
import { Transaction } from "@/hooks/useFinance";
import { enableReminders, disableReminders, getRemindersEnabled } from "@/hooks/useReminders";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  transactions: Transaction[];
  income: number;
  expense: number;
  balance: number;
  onClosed: () => void;
};

export function ProfileDialog({ open, onOpenChange, transactions, income, expense, balance, onClosed }: Props) {
  const { user, signOut } = useAuth();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [reminders, setReminders] = useState<boolean>(() => getRemindersEnabled());

  const toggleReminders = async (v: boolean) => {
    if (v) {
      const ok = await enableReminders();
      if (!ok) { toast.error("Permissão de notificações negada"); return; }
      setReminders(true);
      toast.success("Lembretes ativados");
    } else {
      disableReminders();
      setReminders(false);
    }
  };

  useEffect(() => {
    if (!user || !open) return;
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle()
      .then(({ data }) => setName(data?.display_name ?? ""));
  }, [user?.id, open]);

  const save = async () => {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ display_name: name }).eq("id", user.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Perfil atualizado");
  };

  const initials = (name || user?.email || "U").slice(0, 2).toUpperCase();

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Perfil</DialogTitle>
          </DialogHeader>

          <div className="flex items-center gap-3 py-2">
            <Avatar className="h-14 w-14">
              <AvatarFallback className="bg-primary text-primary-foreground text-sm font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">{name || "Sem nome"}</div>
              <div className="text-[11px] text-muted-foreground truncate">{user?.email}</div>
              <div className="text-[10px] text-income flex items-center gap-1 mt-0.5">
                <Cloud className="w-3 h-3" /> Sincronizado na nuvem
              </div>
            </div>
          </div>

          <Tabs defaultValue="info">
            <TabsList className="grid grid-cols-2 w-full h-9">
              <TabsTrigger value="info" className="text-xs">Informações</TabsTrigger>
              <TabsTrigger value="history" className="text-xs">Histórico</TabsTrigger>
            </TabsList>

            <TabsContent value="info" className="space-y-3 mt-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Nome de exibição</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" />
              </div>
              <Button variant="outline" className="w-full" onClick={save} disabled={busy}>Salvar</Button>

              <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Bell className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium">Lembretes diários</div>
                    <div className="text-[10px] text-muted-foreground truncate">Avisar de gastos do dia e fixas próximas</div>
                  </div>
                </div>
                <Switch checked={reminders} onCheckedChange={toggleReminders} />
              </div>

              <div className="border-t border-border pt-3 space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => { onOpenChange(false); setTimeout(() => setCloseOpen(true), 150); }}
                >
                  <CheckCircle2 className="w-4 h-4 mr-2 text-income" /> Finalizar mês
                </Button>
                <Button
                  variant="ghost"
                  className="w-full justify-start text-expense hover:text-expense"
                  onClick={() => { onOpenChange(false); signOut(); }}
                >
                  <LogOut className="w-4 h-4 mr-2" /> Sair da conta
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="history" className="mt-3">
              <HistoryTab />
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <CloseMonthDialog
        open={closeOpen}
        onOpenChange={setCloseOpen}
        transactions={transactions}
        income={income}
        expense={expense}
        balance={balance}
        onClosed={onClosed}
      />
    </>
  );
}
