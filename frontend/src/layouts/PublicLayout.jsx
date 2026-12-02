import { Outlet } from "react-router-dom";
import TopNav from "../components/TopNav";
import Footer from "../components/Footer";

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
