import { Link } from "react-router-dom";
import TeamflowWorm from "@/components/layout/TeamflowWorm";

const currentYear = new Date().getFullYear();

export default function SiteFooter({ homeTo }: { homeTo: string }) {
  return (
    <footer className="shrink-0 border-t border-border bg-card px-4 sm:px-6">
      <div className="mx-auto grid min-h-14 max-w-7xl grid-cols-[1fr_auto_1fr] items-center py-2 text-sm text-muted-foreground">
        <span aria-hidden="true" />
        <Link
          to={homeTo}
          aria-label="Về trang chính"
          className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <TeamflowWorm className="block h-auto w-20 sm:w-24" />
        </Link>
        <span className="justify-self-end">© {currentYear}</span>
      </div>
    </footer>
  );
}
