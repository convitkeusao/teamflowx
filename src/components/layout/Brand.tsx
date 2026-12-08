import { Link } from "react-router-dom";
import BrandLockup from "./BrandLockup";

export default function Brand({
  to = "/",
  onClick,
  compact = false,
  iconOnly = false,
}: {
  to?: string;
  onClick?: () => void;
  compact?: boolean;
  iconOnly?: boolean;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`inline-flex items-center font-semibold tracking-tight text-foreground transition-colors hover:text-brand-text/80 ${compact ? "text-sm" : "text-base"}`}
    >
      <BrandLockup compact={compact} iconOnly={iconOnly} />
    </Link>
  );
}
