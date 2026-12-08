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

export default function BrandLockup({ className = "", compact = false, iconOnly = false }: { className?: string; compact?: boolean; iconOnly?: boolean }) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      <span aria-hidden="true" className={`${compact ? "size-6" : "size-7"} shrink-0 bg-brand-text`} style={logoMaskStyle} />
      {!iconOnly && <span className={compact ? "text-sm" : undefined}>TeamflowX</span>}
    </span>
  );
}
