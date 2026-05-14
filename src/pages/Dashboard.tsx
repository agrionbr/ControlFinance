import { useMemo, useState } from "react";
import { useAuth } from "@/context/AuthProvider";
import { useTheme } from "@/context/ThemeProvider";
import { useTransactions, useCategories, useSavings, useProfile, useFixedExpenses, Transaction } from "@/hooks/useFinance";
import { SmartCard } from "@/components/SmartCard";
import { Timeline } from "@/components/Timeline";
import { MonthStrip } from "@/components/MonthStrip";
import { SmartCardSkeleton, MonthStripSkeleton, TimelineSkeleton } from "@/components/Skeletons";
import { useReminders } from "@/hooks/useReminders";
import { TransactionDialog } from "@/components/TransactionDialog";
import { SavingsDialog } from "@/components/SavingsDialog";
import { ProfileDialog } from "@/components/ProfileDialog";

import { FixedExpensesTab } from "@/components/FixedExpensesTab";
import { CategoriesTab } from "@/components/CategoriesTab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Plus, Moon, Sun } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function Dashboard() {
  const { user } = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();
  const { data: txs, refresh: refreshTx, loading: loadingTx } = useTransactions();
  const { data: cats, refresh: refreshCats } = useCategories();
  const { data: savings, refresh: refreshSv } = useSavings();
  const { data: fixed } = useFixedExpenses();
  const { hideBalance, toggle: toggleHide } = useProfile();
  useReminders(txs, fixed);

  const [txOpen, setTxOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [svOpen, setSvOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const filteredTxs = useMemo(() => {
    if (!selectedDate) return txs;
    return txs.filter((t) => t.date === selectedDate);
  }, [txs, selectedDate]);

  const { income, expense, balance, savingsTotal } = useMemo(() => {
    const inc = txs.filter((t) => t.type === "entrada").reduce((s, t) => s + Number(t.amount), 0);
    const exp = txs.filter((t) => t.type === "saida").reduce((s, t) => s + Number(t.amount), 0);
    const sv = savings.reduce((s, x) => s + Number(x.amount), 0);
    return { income: inc, expense: exp, balance: inc - exp, savingsTotal: sv };
  }, [txs, savings]);

  const onAdd = () => { setEditing(null); setTxOpen(true); };
  const onEdit = (t: Transaction) => { setEditing(t); setTxOpen(true); };
  const onDelete = async (t: Transaction) => {
    const { error } = await supabase.from("transactions").delete().eq("id", t.id);
    if (error) return toast.error(error.message);
    toast.success("Removido");
    refreshTx();
  };

  const initials = (user?.email ?? "U").slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-background pb-24" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <header className="px-3 sm:px-5 pt-3 pb-1.5 max-w-md mx-auto grid grid-cols-3 items-center">
        <div className="justify-self-start">
          <Button size="icon" variant="ghost" onClick={toggleTheme} aria-label="Alternar tema" className="h-8 w-8">
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
        </div>
        <h1 className="text-sm font-semibold tracking-tight text-center">Control</h1>
        <div className="justify-self-end">
          <button
            onClick={() => setProfileOpen(true)}
            className="rounded-full focus:outline-none focus:ring-2 focus:ring-ring/40 p-0.5"
            aria-label="Perfil"
          >
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary text-primary-foreground text-[11px] font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-3 sm:px-5 space-y-3">
        {loadingTx && txs.length === 0 ? (
          <>
            <SmartCardSkeleton />
            <MonthStripSkeleton />
          </>
        ) : (
          <>
            <SmartCard
              balance={balance}
              income={income}
              expense={expense}
              savings={savingsTotal}
              hideBalance={hideBalance}
              onToggleHide={toggleHide}
              onOpenSavings={() => setSvOpen(true)}
              calendar={
                <MonthStrip
                  transactions={txs}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  inline
                />
              }
            />
          </>
        )}

        <Tabs defaultValue="timeline">
          <TabsList className="grid grid-cols-3 w-full h-8">
            <TabsTrigger value="timeline" className="text-[11px]">Movim.</TabsTrigger>
            <TabsTrigger value="fixed" className="text-[11px]">Fixas</TabsTrigger>
            <TabsTrigger value="categories" className="text-[11px]">Categ.</TabsTrigger>
          </TabsList>

          <TabsContent value="timeline" className="mt-3">
            {selectedDate && (
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-[11px] text-muted-foreground">
                  {new Date(selectedDate + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                  {" · "}
                  {filteredTxs.length} {filteredTxs.length === 1 ? "lançamento" : "lançamentos"}
                </span>
                <button
                  onClick={() => setSelectedDate(null)}
                  className="text-[11px] text-primary font-medium hover:underline"
                >
                  Limpar
                </button>
              </div>
            )}
            <div className="max-h-[52vh] overflow-y-auto pr-1 -mr-1 scroll-smooth overscroll-contain">
              {loadingTx && txs.length === 0 ? (
                <TimelineSkeleton />
              ) : (
                <Timeline
                  transactions={filteredTxs}
                  categories={cats}
                  hideBalance={hideBalance}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onRefresh={refreshTx}
                />
              )}
            </div>
          </TabsContent>
          <TabsContent value="fixed" className="mt-3"><FixedExpensesTab /></TabsContent>
          <TabsContent value="categories" className="mt-3"><CategoriesTab /></TabsContent>
        </Tabs>
      </main>

      <button
        onClick={onAdd}
        className="fixed bottom-5 right-5 w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-float)] flex items-center justify-center hover:scale-105 active:scale-95 transition"
        aria-label="Novo lançamento"
      >
        <Plus className="w-5 h-5" />
      </button>

      <TransactionDialog
        open={txOpen}
        onOpenChange={setTxOpen}
        categories={cats}
        editing={editing}
        onSaved={() => { refreshTx(); refreshCats(); }}
      />
      <SavingsDialog
        open={svOpen}
        onOpenChange={setSvOpen}
        saving={savings[0] ?? null}
        onSaved={() => { refreshSv(); refreshTx(); }}
      />
      <ProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        transactions={txs}
        income={income}
        expense={expense}
        balance={balance}
        onClosed={() => { refreshTx(); }}
      />
    </div>
  );
}
