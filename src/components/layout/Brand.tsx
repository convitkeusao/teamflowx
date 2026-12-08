import { Link } from "react-router-dom";
import BrandLockup from "./BrandLockup";

export default function Brand({
  to = "/",
  onClick,
}: {
  to?: string;
  onClick?: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="inline-flex items-center text-base font-semibold tracking-tight text-foreground transition-colors hover:text-brand-text/80"
    >
      <BrandLockup />
    </Link>
  );
}
