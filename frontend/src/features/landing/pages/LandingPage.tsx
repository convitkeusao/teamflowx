import { Header } from "../components/sections/Header";
import CommentTicker from "../components/sections/CommentTicker";
import CtaSection from "../components/sections/CtaSection";
import FaqSection from "../components/sections/FaqSection";
import FeaturesSection from "../components/sections/FeaturesSection";
import Footer from "../components/sections/Footer";
import HeroSection from "../components/sections/HeroSection";
import { useLandingAuth } from "../hooks/useLandingAuth";
import "../styles/landing.css";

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
