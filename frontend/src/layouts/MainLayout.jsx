import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import WhatsAppButton from "../components/WhatsAppButton";

function MainLayout() {
  const { pathname } = useLocation();

  const isHomePage  = pathname === "/";
  const isPromoPage = pathname.startsWith("/promos/");
  const isAdmin     = pathname.startsWith("/admin");

  // Promo pages (like Bali) get the same hero-overlay shell as the homepage:
  // transparent navbar, no top padding on app-main.
  const isHeroShell = isHomePage || isPromoPage;

  return (
    <div className={isHeroShell ? "app-shell app-shell-home" : "app-shell"}>
      <Navbar />
      <main className="app-main">
        <Outlet />
      </main>
      <Footer />
      {!isAdmin && !isPromoPage && <WhatsAppButton />}
    </div>
  );
}

export default MainLayout;
