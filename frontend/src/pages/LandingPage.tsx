import { Header } from "../features/landing/components/sections/Header";
import CommentTicker from "../features/landing/components/sections/CommentTicker";
import CtaSection from "../features/landing/components/sections/CtaSection";
import FaqSection from "../features/landing/components/sections/FaqSection";
import FeaturesSection from "../features/landing/components/sections/FeaturesSection";
import Footer from "../features/landing/components/sections/Footer";
import HeroSection from "../features/landing/components/sections/HeroSection";
import { useLandingAuth } from "../features/landing/hooks/useLandingAuth";
import "../features/landing/styles/landing.css";

export default function LandingPage() {
  const { signedIn, destination } = useLandingAuth();

  return (
    <div id="top" className="landing-page">
      <a className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-none focus:bg-[var(--landing-blue)] focus:px-3 focus:py-2 focus:text-[var(--landing-background)]" href="#landing-main">
        Bỏ qua đến nội dung chính
      </a>
      <Header destination={destination} signedIn={signedIn} />
      <main id="landing-main">
        <HeroSection destination={destination} signedIn={signedIn} />
        <FeaturesSection />
        <CommentTicker />
        <FaqSection>
          <CtaSection />
        </FaqSection>
      </main>
      <Footer expanded />
    </div>
  );
}
