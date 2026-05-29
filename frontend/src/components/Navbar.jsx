import { Link, useLocation } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import styled from "styled-components";
import { Menu, X, Phone } from "lucide-react";
import InquiryForm from "./InquiryForm";
import QuoteModal from "./QuoteModal";
import Button from "./ui/Button";
import logoDark from "../assets/cit-logo-dark.png";
import logoLight from "../assets/cit-logo-light.png";

const Nav = styled.header`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  background: ${p => p.$overlay ? "transparent" : "rgba(255,255,255,0.95)"};
  backdrop-filter: ${p => p.$overlay ? "none" : "blur(12px) saturate(180%)"};
  border-bottom: 1px solid ${p => p.$overlay ? "transparent" : "rgba(0,0,0,0.08)"};
  box-shadow: ${p => p.$overlay ? "none" : "0 2px 20px rgba(0,0,0,0.06)"};
  transition: background 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease, backdrop-filter 0.22s ease;
`;

const NavContainer = styled.div`
  max-width: 1220px;
  margin: 0 auto;
  padding: 0 24px;
  height: 82px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;

  @media (max-width: 480px) {
    padding: 0 12px;
    gap: 8px;
  }
`;

const Brand = styled(Link)`
  text-decoration: none;
  display: flex;
  align-items: center;
  flex-shrink: 0;
 padding-top: 20px;
 padding-bottom:10px;

  img {
    display: block;
    width: 190px;
    height: auto;
    max-height: 90px;
    object-fit: contain;
  }

  @media (max-width: 480px) {
    img {
      width: 142px;
      max-height:90;
    }
  }
`;

const NavLinks = styled.nav`
  display: flex;
  align-items: center;
  gap: 30px;
  @media (max-width: 1024px) { display: none; }
`;

const NavLink = styled(Link)`
  font-size: 14px;
  font-weight: 600;
  color: ${p => p.$overlay ? "#ffffff" : (p.$active ? "#000000" : "#1A1A1A")};
  text-decoration: none;
  transition: color 0.2s;
  border-bottom: 2px solid ${p => p.$active && !p.$overlay ? "#000000" : "transparent"};
  padding-bottom: 2px;
  white-space: nowrap;
  &:hover { color: ${p => p.$overlay ? "#FFD700" : "#000000"}; }
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  @media (max-width: 480px) {
    gap: 6px;
  }

  @media (max-width: 1024px) {
    .nav-header-quote {
      display: none !important;
    }
  }
`;

const PhoneLink = styled.a`
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 14px;
  font-weight: 700;
  color: ${p => p.$overlay ? "#ffffff" : "#475569"};
  text-decoration: none;
  padding: 7px 14px;
  border-radius: 10px;
  border: 1px solid ${p => p.$overlay ? "rgba(255, 255, 255, 0.48)" : "#e2e8f0"};
  transition: all 0.2s;
  white-space: nowrap;
  &:hover {
    border-color: ${p => p.$overlay ? "#ffffff" : "#000000"};
    color: ${p => p.$overlay ? "#ffffff" : "#000000"};
    background: ${p => p.$overlay ? "rgba(255, 255, 255, 0.12)" : "transparent"};
  }
  @media (max-width: 600px) { display: none; }
`;

const HamBtn = styled.button`
  display: none;
  background: transparent;
  border: none;
  color: ${p => p.$overlay ? "#ffffff" : "#475569"};
  cursor: pointer;
  padding: 8px;
  border-radius: 10px;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  min-height: 40px;
  &:hover {
    background: ${p => p.$overlay ? "rgba(255, 255, 255, 0.12)" : "#f1f5f9"};
    color: ${p => p.$overlay ? "#ffffff" : "#000000"};
  }
  @media (max-width: 1024px) { display: flex; }
`;

const MobileMenu = styled.div`
  display: none;
  @media (max-width: 1024px) {
    display: ${p => p.$open ? "flex" : "none"};
    flex-direction: column;
    background: #fff;
    border-top: 1px solid #e2e8f0;
    padding: 12px 20px 20px;
    gap: 4px;
    box-shadow: 0 8px 20px rgba(0,0,0,0.08);
    position: absolute;
    top: 82px;
    left: 0;
    right: 0;
    z-index: 999;
    max-height: calc(100svh - 82px);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
`;

const MobileLink = styled(Link)`
  font-size: 16px;
  font-weight: 600;
  color: ${p => p.$active ? "#000000" : "#1A1A1A"};
  text-decoration: none;
  padding: 12px 16px;
  border-radius: 12px;
  background: ${p => p.$active ? "#fff7df" : "transparent"};
  border: 1px solid ${p => p.$active ? "rgba(255, 165, 0, 0.28)" : "transparent"};
  min-height: 44px;
  display: flex;
  align-items: center;
  &:hover {
    background: #fffaf0;
    border-color: rgba(255, 165, 0, 0.22);
    color: #000000;
  }
`;

function Navbar() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showQuote, setShowQuote] = useState(false);
  useEffect(() => { const h = () => setShowQuote(true); window.addEventListener("openQuoteModal", h); return () => window.removeEventListener("openQuoteModal", h); }, []);
  const [isScrolled, setIsScrolled] = useState(false);
  const closeQuote = useCallback(() => setShowQuote(false), []);
  const isHome = pathname === "/";
  const isPromo = pathname.startsWith("/promos/");
  const isHeroOverlay = (isHome || isPromo) && !isScrolled;

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 24);

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });

    return () => window.removeEventListener("scroll", updateScrollState);
  }, [pathname]);

  const navItems = [
    { to: "/", label: "Home" },
    { to: "/tours", label: "Tours" },
    { to: "/domestic-destinations", label: "Domestic Tours" },
    { to: "/international-destinations", label: "International Tours" },
    { to: "/blogs", label: "Blogs" },
  ];
  const closeMobileMenu = () => {
    setMobileOpen(false);
  };

  return (
    <Nav $overlay={isHeroOverlay}>
      <NavContainer>
        <Brand to="/" $overlay={isHeroOverlay} aria-label="CITraveller home">
          <img
            src={isHeroOverlay ? logoLight : logoDark}
            alt="Celebrate India Traveller"
          />
        </Brand>

        <NavLinks>
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              $active={item.to === "/" ? pathname === "/" : pathname.startsWith(item.to)}
              $overlay={isHeroOverlay}
            >
              {item.label}
            </NavLink>
          ))}
        </NavLinks>

        <Actions>
          <PhoneLink href="tel:+917588800770" $overlay={isHeroOverlay}><Phone size={15} /> +917588800770</PhoneLink>
          <Button
            size="sm"
            className={`${isHeroOverlay ? "nav-plan-btn" : ""} nav-header-quote`}
            onClick={() => setShowQuote(true)}
          >
            {isHome ? "Plan a Trip" : "Get Free Quote"}
          </Button>
          <HamBtn type="button" onClick={() => setMobileOpen(o => !o)} aria-label="Toggle menu" $overlay={isHeroOverlay}>
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </HamBtn>
        </Actions>
      </NavContainer>

      <MobileMenu $open={mobileOpen}>
        {navItems.map(item => (
          <MobileLink
            key={item.to}
            to={item.to}
            $active={item.to === "/" ? pathname === "/" : pathname.startsWith(item.to)}
            onClick={closeMobileMenu}
          >
            {item.label}
          </MobileLink>
        ))}
      </MobileMenu>

      <QuoteModal
        open={showQuote}
        title="Plan Your Dream Trip"
        subtitle="We'll call you within 2 hours"
        onClose={closeQuote}
      >
        <InquiryForm onClose={closeQuote} />
      </QuoteModal>
    </Nav>
  );
}

export default Navbar;
