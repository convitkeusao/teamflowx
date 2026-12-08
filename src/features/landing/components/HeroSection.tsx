import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getOAuthUrl } from "@/lib/http";
import googleMark from "@/assets/google.svg";
import Brand from "@/components/layout/Brand";
import TeamflowWorm from "@/components/layout/TeamflowWorm";

type HeroSectionProps = {
  destination: string;
  signedIn: boolean;
};

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-current">
      <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.75-1.32-3.75-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 1.7 2.61 1.21 3.25.93.1-.72.39-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.04-1.15 3.04-1.15.61 1.54.23 2.68.12 2.96.71.78 1.14 1.78 1.14 3.01 0 4.29-2.61 5.23-5.1 5.5.4.35.76 1.03.76 2.08v3.06c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
    </svg>
  );
}

export default function HeroSection({
  destination,
  signedIn,
}: HeroSectionProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");

  const handleEmailSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate(`/auth?email=${encodeURIComponent(email.trim())}&autoOtp=1`);
  };

  return (
    <section
      aria-labelledby="hero-heading"
      className="landing-hero-section relative flex flex-col items-center px-5 sm:px-8"
    >
      <div className="landing-hero-content mx-auto w-full max-w-5xl text-center">
        <h1 id="hero-heading" className="sr-only">Plan together. Build together.</h1>
        <TeamflowWorm className="landing-hero-worm landing-enter" />
        <div className="landing-brand landing-hero-brand">
          <Brand />
        </div>
        {signedIn ? (
          <div className="landing-enter landing-enter--delayed mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to={destination} className="landing-primary-button h-11 gap-2 px-5 text-sm font-semibold">
              Mở workspace
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="landing-enter landing-enter--delayed mx-auto mt-8 flex w-full max-w-2xl flex-col justify-center gap-3 sm:flex-row">
            <form
              onSubmit={handleEmailSubmit}
              className="landing-email-group flex min-w-0 flex-1 items-center gap-2 border p-1"
            >
              <label className="sr-only" htmlFor="landing-login-email">Email</label>
              <input
                id="landing-login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Nhập email của bạn"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="landing-email-input h-11 min-w-0 flex-1 px-3 text-sm outline-none"
              />
              <button
                type="submit"
                className="landing-primary-button h-11 shrink-0 px-3 text-sm font-semibold sm:px-5"
              >
                Đăng nhập
              </button>
            </form>
            <div className="grid w-full shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:w-auto sm:gap-3">
              <button
                type="button"
                className="landing-secondary-button h-11 sm:h-[3.375rem] gap-2 px-3 text-sm font-semibold sm:px-5"
                onClick={() => window.location.assign(getOAuthUrl("github"))}
              >
                <GitHubMark />
                GitHub
              </button>
              <span className="text-sm text-muted-foreground">hoặc</span>
              <button
                type="button"
                className="landing-secondary-button h-11 sm:h-[3.375rem] gap-2 px-3 text-sm font-semibold sm:px-5"
                onClick={() => window.location.assign(getOAuthUrl("google"))}
              >
                <img src={googleMark} alt="" width={18} height={18} className="shrink-0" />
                Google
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
