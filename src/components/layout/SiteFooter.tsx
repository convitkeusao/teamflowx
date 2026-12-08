import { Link } from "react-router-dom";

export default function SiteFooter() {
  return (
    <footer className="shrink-0 border-t border-border bg-card px-4 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2 text-sm text-muted-foreground">
        <Link to="/" className="inline-flex min-h-10 items-center hover:text-foreground" aria-label="TeamflowX — Trang chủ">
          TeamflowX <span className="ml-2">© {new Date().getFullYear()}</span>
        </Link>
      </div>
    </footer>
  );
}
