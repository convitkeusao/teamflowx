import { Link, useLocation } from "react-router-dom";

const links = [
  { label: "Tính năng", hash: "features" },
  { label: "Câu hỏi thường gặp", hash: "faq" },
];

export default function SiteFooter() {
  const { pathname } = useLocation();
  const landingPath = pathname === "/" || pathname === "/home" ? "" : "/";

  return (
    <footer className="shrink-0 border-t border-border bg-card px-4 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2 text-sm text-muted-foreground">
        <Link to="/" className="inline-flex min-h-10 items-center hover:text-foreground" aria-label="TeamflowX — Trang chủ">
          TeamflowX <span className="ml-2">© {new Date().getFullYear()}</span>
        </Link>
        <nav aria-label="Điều hướng cuối trang">
          <ul className="flex flex-wrap gap-x-5">
            {links.map(({ label, hash }) => (
              <li key={hash}>
                <a className="inline-flex min-h-10 items-center hover:text-foreground" href={`${landingPath}#${hash}`}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
