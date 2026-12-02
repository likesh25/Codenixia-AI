import { useEffect } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { AppProvider } from "./context/AppContext";
import PublicLayout from "./layouts/PublicLayout";
import LandingPage from "./pages/LandingPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import { Brand, Button } from "./components/ui";

function ScrollManager() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const node = document.querySelector(location.hash);
      if (node) {
        node.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname, location.hash]);

  return null;
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-mist px-4 py-16 text-center">
      <Brand />
      <span className="mt-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
        <Compass className="h-7 w-7" />
      </span>
      <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-brand-600">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.035em] text-ink">Page not found</h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        The page you are looking for does not exist. Return to the TechNova Academy site or open the
        admin portal.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to="/">
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" /> Back to site
          </Button>
        </Link>
        <Link to="/admin/login">
          <Button>Admin portal</Button>
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <ScrollManager />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
        </Route>
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppProvider>
  );
}
