ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.savings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.categories;
ALTER PUBLICATION supabase_realtime ADD TABLE public.fixed_expenses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.monthly_reports;
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;

ALTER TABLE public.transactions REPLICA IDENTITY FULL;
ALTER TABLE public.savings REPLICA IDENTITY FULL;
ALTER TABLE public.categories REPLICA IDENTITY FULL;
ALTER TABLE public.fixed_expenses REPLICA IDENTITY FULL;
ALTER TABLE public.monthly_reports REPLICA IDENTITY FULL;
ALTER TABLE public.profiles REPLICA IDENTITY FULL;