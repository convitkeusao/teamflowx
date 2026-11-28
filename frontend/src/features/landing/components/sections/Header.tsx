import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import Brand from "@/shared/components/brand/Brand";
import { ArrowUpRight, Menu, X } from "lucide-react";

type HeaderProps = {
  destination: string;
  signedIn: boolean;
};

export function Header({
  destination,
  signedIn,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const actionLabel = signedIn ? "Bảng điều khiển" : "Đăng nhập";

  return (
    <header
      className="landing-header sticky top-0 z-50 border-b"
      onKeyDown={(event) => {
        if (event.key === "Escape" && mobileMenuOpen) {
          setMobileMenuOpen(false);
          menuToggle.current?.focus();
        }
      }}
    >
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="landing-brand"><Brand /></div>

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-7 md:flex">
          <a href="#features" className="landing-nav-link text-sm">Tính năng</a>
          <a href="#comments" className="landing-nav-link text-sm">Đánh giá</a>
          <a href="#faq" className="landing-nav-link text-sm">Câu hỏi</a>
          <Link to={destination} className="landing-primary-button h-9 gap-2 rounded-none px-3 text-sm font-semibold">
            {actionLabel}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </nav>

        <button
          type="button"
          ref={menuToggle}
          className="landing-menu-toggle inline-grid size-9 place-items-center md:hidden [&>svg]:size-4"
          aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="landing-mobile-menu"
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>

        <nav
          id="landing-mobile-menu"
          aria-label="Điều hướng chính"
          className={`landing-mobile-menu absolute inset-x-0 top-full gap-1 px-4 py-3 md:hidden ${mobileMenuOpen ? "grid" : "hidden"}`}
        >
          <a href="#features" className="landing-nav-link rounded-none px-3 py-2.5 text-sm" onClick={() => setMobileMenuOpen(false)}>Tính năng</a>
          <a href="#comments" className="landing-nav-link rounded-none px-3 py-2.5 text-sm" onClick={() => setMobileMenuOpen(false)}>Đánh giá</a>
          <a href="#faq" className="landing-nav-link rounded-none px-3 py-2.5 text-sm" onClick={() => setMobileMenuOpen(false)}>Câu hỏi</a>
          <Link to={destination}
            className="landing-primary-button mt-2 h-10 gap-2 rounded-none text-sm font-semibold"
            onClick={() => setMobileMenuOpen(false)}
          >
            {actionLabel}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
