import ActivityGridBackground from "@/shared/components/ui/activity-grid-background";

export default function CtaSection() {
  return (
    <section aria-labelledby="landing-cta-heading" className="landing-cta relative isolate grid min-h-20 place-items-center overflow-hidden p-3 text-center md:min-h-32 md:p-5">
      <ActivityGridBackground className="activity-grid-background--canvas" trackPointerOnParent />
      <h2 id="landing-cta-heading" className="relative z-10 text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-semibold tracking-tight">
        TeamflowX
      </h2>
    </section>
  );
}
