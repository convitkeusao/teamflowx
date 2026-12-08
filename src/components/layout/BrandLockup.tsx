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

export default function BrandLockup({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      <span aria-hidden="true" className="size-7 shrink-0 bg-brand-text" style={logoMaskStyle} />
      <span>TeamflowX</span>
    </span>
  );
}
