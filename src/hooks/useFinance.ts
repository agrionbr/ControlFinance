import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthProvider";
import { cacheGetSync, cacheSet } from "@/lib/localCache";

export type Category = {
  id: string;
  user_id: string;
  name: string;
  kind: "fixa" | "variavel" | "divida" | "receita";
  icon: string | null;
  color: string | null;
};

export type Transaction = {
  id: string;
  user_id: string;
  amount: number;
  description: string;
  date: string;
  type: "entrada" | "saida";
  category_id: string | null;
  category_kind: "fixa" | "variavel" | "divida" | "receita" | null;
  is_savings: boolean;
};

export type FixedExpense = {
  id: string;
  user_id: string;
  description: string;
  amount: number;
  due_day: number;
  category_id: string | null;
  active: boolean;
};

export type Saving = {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  goal: number | null;
};

export type MonthlyReport = {
  id: string;
  month: number;
  year: number;
  total_income: number;
  total_expense: number;
  ending_balance: number;
  savings_amount: number;
  closed_at: string;
};

export function useTransactions() {
  const { user } = useAuth();
  const [data, setData] = useState<Transaction[]>(() => cacheGetSync<Transaction[]>(user?.id, "tx") ?? []);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    if (!user) return;
    if (!navigator.onLine) { setLoading(false); return; }
    const { data: rows, error } = await supabase
      .from("transactions")
      .select("*")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });
    if (!error && rows) {
      setData(rows as Transaction[]);
      cacheSet(user.id, "tx", rows);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!user) return;
    // hydrate from cache immediately
    const cached = cacheGetSync<Transaction[]>(user.id, "tx");
    if (cached) setData(cached);
    refresh();
    const onOnline = () => refresh();
    window.addEventListener("online", onOnline);
    const ch = supabase
      .channel(`tx-${user.id}-${Math.random()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "transactions" }, () => refresh())
      .subscribe();
    return () => {
      window.removeEventListener("online", onOnline);
      supabase.removeChannel(ch);
    };
  }, [user?.id]);

  return { data, loading, refresh };
}

export function useCategories() {
  const { user } = useAuth();
  const [data, setData] = useState<Category[]>(() => cacheGetSync<Category[]>(user?.id, "cat") ?? []);

  const refresh = async () => {
    if (!user) return;
    if (!navigator.onLine) return;
    const { data: rows, error } = await supabase.from("categories").select("*").order("name");
    if (!error && rows) {
      setData(rows as Category[]);
      cacheSet(user.id, "cat", rows);
    }
  };

  useEffect(() => {
    if (!user) return;
    const cached = cacheGetSync<Category[]>(user.id, "cat");
    if (cached) setData(cached);
    refresh();
    const onOnline = () => refresh();
    window.addEventListener("online", onOnline);
    const ch = supabase
      .channel(`cat-${user.id}-${Math.random()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, () => refresh())
      .subscribe();
    return () => {
      window.removeEventListener("online", onOnline);
      supabase.removeChannel(ch);
    };
  }, [user?.id]);

  return { data, refresh };
}

export function useFixedExpenses() {
  const { user } = useAuth();
  const [data, setData] = useState<FixedExpense[]>(() => cacheGetSync<FixedExpense[]>(user?.id, "fe") ?? []);

  const refresh = async () => {
    if (!user) return;
    if (!navigator.onLine) return;
    const { data: rows, error } = await supabase.from("fixed_expenses").select("*").order("due_day");
    if (!error && rows) {
      setData(rows as FixedExpense[]);
      cacheSet(user.id, "fe", rows);
    }
  };

  useEffect(() => {
    if (!user) return;
    const cached = cacheGetSync<FixedExpense[]>(user.id, "fe");
    if (cached) setData(cached);
    refresh();
    const onOnline = () => refresh();
    window.addEventListener("online", onOnline);
    const ch = supabase
      .channel(`fe-${user.id}-${Math.random()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "fixed_expenses" }, () => refresh())
      .subscribe();
    return () => {
      window.removeEventListener("online", onOnline);
      supabase.removeChannel(ch);
    };
  }, [user?.id]);

  return { data, refresh };
}

export function useSavings() {
  const { user } = useAuth();
  const [data, setData] = useState<Saving[]>(() => cacheGetSync<Saving[]>(user?.id, "sv") ?? []);

  const refresh = async () => {
    if (!user) return;
    if (!navigator.onLine) return;
    const { data: rows, error } = await supabase.from("savings").select("*").order("created_at");
    if (!error && rows) {
      setData(rows as Saving[]);
      cacheSet(user.id, "sv", rows);
    }
  };

  useEffect(() => {
    if (!user) return;
    const cached = cacheGetSync<Saving[]>(user.id, "sv");
    if (cached) setData(cached);
    refresh();
    const onOnline = () => refresh();
    window.addEventListener("online", onOnline);
    const ch = supabase
      .channel(`sv-${user.id}-${Math.random()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "savings" }, () => refresh())
      .subscribe();
    return () => {
      window.removeEventListener("online", onOnline);
      supabase.removeChannel(ch);
    };
  }, [user?.id]);

  return { data, refresh };
}

export function useProfile() {
  const { user } = useAuth();
  const [hideBalance, setHideBalance] = useState<boolean>(
    () => cacheGetSync<{ hide_balance: boolean }>(user?.id, "profile")?.hide_balance ?? false
  );

  useEffect(() => {
    if (!user) return;
    const cached = cacheGetSync<{ hide_balance: boolean }>(user.id, "profile");
    if (cached) setHideBalance(!!cached.hide_balance);
    if (!navigator.onLine) return;
    supabase
      .from("profiles")
      .select("hide_balance")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setHideBalance(!!data.hide_balance);
          cacheSet(user.id, "profile", data);
        }
      });
  }, [user?.id]);

  const toggle = async () => {
    if (!user) return;
    const next = !hideBalance;
    setHideBalance(next);
    cacheSet(user.id, "profile", { hide_balance: next });
    if (navigator.onLine) {
      await supabase.from("profiles").update({ hide_balance: next }).eq("id", user.id);
    }
  };

  return { hideBalance, toggle };
}
