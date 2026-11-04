import { Link } from "react-router-dom";
import teamflowLogo2x from "../../assets/logo-72.png?no-inline";

const logoMaskStyle = {
  maskImage: `url("${teamflowLogo2x}")`,
  WebkitMaskImage: `url("${teamflowLogo2x}")`,
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat",
  maskPosition: "center",
  WebkitMaskPosition: "center",
  maskSize: "contain",
  WebkitMaskSize: "contain",
} as const;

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
      <span aria-hidden="true" className="size-7 shrink-0 bg-brand-text" style={logoMaskStyle} />
      <span>TeamflowX</span>
    </Link>
  );
}
