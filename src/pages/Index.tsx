import { useAuth } from "@/context/AuthProvider";
import Auth from "./Auth";
import Dashboard from "./Dashboard";

const Index = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground text-sm">Carregando…</div>;
  return user ? <Dashboard /> : <Auth />;
};

export default Index;
