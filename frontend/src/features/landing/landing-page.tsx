"use client";

import * as React from "react";
import { AnnouncementBanner } from "./announcement-banner";
import { FAQSection, FinalCTA, LandingFooter } from "./faq-and-footer";
import { FeatureSections } from "./feature-sections";
import { HeroSection } from "./hero-section";
import { LandingNavbar } from "./landing-navbar";
import "./landing.css";

export function LandingPage() {
  const [bannerVisible, setBannerVisible] = React.useState(true);
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".ff-reveal"));
    if (nodes.length === 0) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      nodes.forEach((n) => {
        n.dataset.visible = "true";
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.visible = "true";
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="ff-landing-root">
      <AnnouncementBanner
        visible={bannerVisible}
        onDismiss={() => setBannerVisible(false)}
      />
      <LandingNavbar scrolled={scrolled} />
      <main>
        <HeroSection />
        <FeatureSections />
        <FAQSection />
        <FinalCTA />
      </main>
      <LandingFooter />
    </div>
  );
}
