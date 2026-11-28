import Brand from "@/shared/components/brand/Brand";
import SiteFooterBottom from "@/shared/components/brand/SiteFooterBottom";
import { useLocation } from "react-router-dom";

const footerLinks = [
  { label: "Tính năng", href: "#features" },
  { label: "Câu hỏi thường gặp", href: "#faq" },
  { label: "Về đầu trang", href: "#top" },
];
const currentYear = new Date().getFullYear();

export default function Footer({ expanded = false }: { expanded?: boolean }) {
  const { pathname } = useLocation();
  const landingPath = pathname === "/" || pathname === "/home" ? "" : "/";

  if (expanded) {
    return (
      <footer className="landing-footer landing-footer--expanded border-t px-5 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="py-9 lg:py-12">
            <div className="landing-brand"><Brand /></div>
            <p className="landing-muted mt-3 max-w-xs text-sm leading-6">
              Quản lý dự án, theo dõi tiến độ và cộng tác cùng nhóm trong một workspace.
            </p>
          </div>
          <div className="landing-footer-bottom border-t">
            <SiteFooterBottom onLandingPage />
          </div>
        </div>
      </footer>
    );
  }


  return (
    <footer className="landing-footer border-t border-border bg-background px-5 py-8 sm:px-8 lg:px-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start gap-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="landing-brand"><Brand /></div>
        <nav aria-label="Điều hướng cuối trang">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {footerLinks.map(({ label, href }) => (
              <li key={href}>
                <a className="landing-footer-link text-sm text-muted-foreground transition-colors hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" href={`${landingPath}${href}`}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <small className="landing-muted text-muted-foreground">© {currentYear} TeamflowX</small>
      </div>
    </footer>
  );
}
