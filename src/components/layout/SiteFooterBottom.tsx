const landingLinks = [
  { label: "Tính năng", href: "#features" },
  { label: "Đánh giá", href: "#comments" },
  { label: "Câu hỏi thường gặp", href: "#faq" },
  { label: "Gửi yêu cầu hỗ trợ", href: "#support" },
];

const currentYear = new Date().getFullYear();

export default function SiteFooterBottom({ onLandingPage = false }: { onLandingPage?: boolean }) {
  const landingPath = onLandingPage ? "" : "/";

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
      <small className="landing-muted text-muted-foreground">© {currentYear} TeamflowX</small>
      <nav aria-label="Điều hướng cuối trang">
        <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {landingLinks.map(({ label, href }) => (
            <li key={href}>
              <a className="landing-footer-link inline-flex py-2 text-muted-foreground hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" href={`${landingPath}${href}`}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <a className="landing-footer-link inline-flex min-h-10 items-center text-sm font-medium text-muted-foreground hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" href={`${landingPath}#top`}>
        Về đầu trang
      </a>
    </div>
  );
}
