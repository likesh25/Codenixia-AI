import { useEffect } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { AppProvider } from "./context/AppContext";
import PublicLayout from "./layouts/PublicLayout";
import LandingPage from "./pages/LandingPage";
import ChatPage from "./pages/ChatPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import { Brand, Button } from "./components/ui";

const titles = {
  "/": "Codenixia AI · Field guide to practical tech courses",
  "/chat": "Ask Codenixia AI · Codenixia AI",
  "/admin/login": "Admin sign in · Codenixia AI",
  "/admin/dashboard": "Admissions dashboard · Codenixia AI",
};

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

  useEffect(() => {
    document.title = titles[location.pathname] || "Codenixia AI";
  }, [location.pathname]);

  return null;
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-16 text-center">
      <Brand />
      <span className="mt-10 flex h-14 w-14 items-center justify-center border border-line bg-mist text-brand-700">
        <Compass className="h-7 w-7" />
      </span>
      <p className="mt-5 font-display text-5xl font-semibold tracking-[-0.04em] text-brand-800/25">
        404
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em] text-ink">
        This page is not in the guide.
      </h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
        The page you are looking for does not exist. Return to the catalog or ask Codenixia where to
        go next.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Link to="/">
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" /> Back to the guide
          </Button>
        </Link>
        <Link to="/chat">
          <Button>Ask Codenixia</Button>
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
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppProvider>
  );
}
