CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email,'@',1)));

  INSERT INTO public.categories (user_id, name, kind, color, icon) VALUES
    (NEW.id, 'Salário', 'receita', '#22c55e', 'Wallet'),
    (NEW.id, 'Freelance', 'receita', '#10b981', 'Briefcase'),
    (NEW.id, 'Investimentos', 'receita', '#06b6d4', 'TrendingUp'),
    (NEW.id, 'Aluguel', 'fixa', '#ef4444', 'Home'),
    (NEW.id, 'Internet', 'fixa', '#f97316', 'Wifi'),
    (NEW.id, 'Energia', 'fixa', '#eab308', 'Zap'),
    (NEW.id, 'Água', 'fixa', '#3b82f6', 'Droplet'),
    (NEW.id, 'Mercado', 'variavel', '#84cc16', 'ShoppingCart'),
    (NEW.id, 'Transporte', 'variavel', '#a855f7', 'Car'),
    (NEW.id, 'Lazer', 'variavel', '#ec4899', 'Music'),
    (NEW.id, 'Saúde', 'variavel', '#14b8a6', 'Heart'),
    (NEW.id, 'Educação', 'variavel', '#6366f1', 'BookOpen'),
    (NEW.id, 'Cartão de Crédito', 'divida', '#dc2626', 'CreditCard'),
    (NEW.id, 'Empréstimo', 'divida', '#b91c1c', 'Landmark');

  INSERT INTO public.savings (user_id, name, amount) VALUES (NEW.id, 'Reserva', 0);

  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Seed defaults for existing users that don't have categories yet
INSERT INTO public.categories (user_id, name, kind, color, icon)
SELECT u.id, c.name, c.kind::category_kind, c.color, c.icon
FROM auth.users u
CROSS JOIN (VALUES
  ('Salário','receita','#22c55e','Wallet'),
  ('Freelance','receita','#10b981','Briefcase'),
  ('Investimentos','receita','#06b6d4','TrendingUp'),
  ('Aluguel','fixa','#ef4444','Home'),
  ('Internet','fixa','#f97316','Wifi'),
  ('Energia','fixa','#eab308','Zap'),
  ('Água','fixa','#3b82f6','Droplet'),
  ('Mercado','variavel','#84cc16','ShoppingCart'),
  ('Transporte','variavel','#a855f7','Car'),
  ('Lazer','variavel','#ec4899','Music'),
  ('Saúde','variavel','#14b8a6','Heart'),
  ('Educação','variavel','#6366f1','BookOpen'),
  ('Cartão de Crédito','divida','#dc2626','CreditCard'),
  ('Empréstimo','divida','#b91c1c','Landmark')
) AS c(name, kind, color, icon)
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE user_id = u.id);