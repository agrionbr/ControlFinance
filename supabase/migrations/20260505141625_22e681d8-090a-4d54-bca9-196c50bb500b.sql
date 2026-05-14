
-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  hide_balance BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Auto-create profile trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email,'@',1)));
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Categories
CREATE TYPE public.category_kind AS ENUM ('fixa','variavel','divida','receita');
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind public.category_kind NOT NULL DEFAULT 'variavel',
  icon TEXT DEFAULT 'Tag',
  color TEXT DEFAULT '#94a3b8',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cat all own" ON public.categories FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Transactions
CREATE TYPE public.tx_type AS ENUM ('entrada','saida');
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(14,2) NOT NULL,
  description TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  type public.tx_type NOT NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  category_kind public.category_kind,
  is_savings BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tx all own" ON public.transactions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX tx_user_date ON public.transactions(user_id, date DESC);

-- Fixed expenses
CREATE TABLE public.fixed_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL,
  due_day INT NOT NULL CHECK (due_day BETWEEN 1 AND 31),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.fixed_expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "fe all own" ON public.fixed_expenses FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Savings (cofrinho)
CREATE TABLE public.savings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Reserva',
  amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  goal NUMERIC(14,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.savings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sv all own" ON public.savings FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Monthly reports
CREATE TABLE public.monthly_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month INT NOT NULL,
  year INT NOT NULL,
  total_income NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_expense NUMERIC(14,2) NOT NULL DEFAULT 0,
  ending_balance NUMERIC(14,2) NOT NULL DEFAULT 0,
  savings_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  closed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.monthly_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mr all own" ON public.monthly_reports FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Archived transactions
CREATE TABLE public.archived_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  report_id UUID REFERENCES public.monthly_reports(id) ON DELETE CASCADE,
  original_id UUID,
  amount NUMERIC(14,2) NOT NULL,
  description TEXT NOT NULL,
  date DATE NOT NULL,
  type public.tx_type NOT NULL,
  category_kind public.category_kind,
  category_name TEXT,
  archived_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.archived_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "at all own" ON public.archived_transactions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Close month RPC: archives transactions, creates report, deletes transactions, keeps savings
CREATE OR REPLACE FUNCTION public.close_month(p_month INT, p_year INT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user UUID := auth.uid();
  v_income NUMERIC(14,2);
  v_expense NUMERIC(14,2);
  v_savings NUMERIC(14,2);
  v_balance NUMERIC(14,2);
  v_report UUID;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'unauthenticated'; END IF;

  SELECT COALESCE(SUM(CASE WHEN type='entrada' THEN amount ELSE 0 END),0),
         COALESCE(SUM(CASE WHEN type='saida' THEN amount ELSE 0 END),0)
  INTO v_income, v_expense
  FROM public.transactions WHERE user_id = v_user;

  SELECT COALESCE(SUM(amount),0) INTO v_savings FROM public.savings WHERE user_id = v_user;
  v_balance := v_income - v_expense;

  INSERT INTO public.monthly_reports(user_id, month, year, total_income, total_expense, ending_balance, savings_amount)
  VALUES (v_user, p_month, p_year, v_income, v_expense, v_balance, v_savings)
  RETURNING id INTO v_report;

  INSERT INTO public.archived_transactions(user_id, report_id, original_id, amount, description, date, type, category_kind, category_name)
  SELECT t.user_id, v_report, t.id, t.amount, t.description, t.date, t.type, t.category_kind, c.name
  FROM public.transactions t LEFT JOIN public.categories c ON c.id = t.category_id
  WHERE t.user_id = v_user;

  DELETE FROM public.transactions WHERE user_id = v_user;
  RETURN v_report;
END; $$;
