
REVOKE EXECUTE ON FUNCTION public.close_month(INT,INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.close_month(INT,INT) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
