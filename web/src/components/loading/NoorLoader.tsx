"use client";

import { useEffect, useState, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { NoorLoaderScene } from "./NoorLoaderScene";
import { siteConfig } from "@/config/site";
import { useAuth } from "@/components/auth-provider";
import "./NoorLoader.css";

const SEEN_KEY = "noor_loader_seen";

/** Read once, as the page loads: finishing the animation must not cut its own exit short. */
const seenEarlier = (() => {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
})();

const neverChanges = () => () => {};

/**
 * The welcome screen, shown once per browser tab on the public site.
 *
 * It holds the page back for its animation, so it is kept out of the dashboard, which has its own
 * loading states and is opened many times a day.
 */
export function NoorLoader() {
  const pathname = usePathname();
  // Decided by the page first opened: moving from the dashboard to the site is not an arrival.
  const [wanted] = useState(() => !/^\/(dashboard|admin)(\/|$)/.test(pathname));
  const seen = useSyncExternalStore(neverChanges, () => seenEarlier, () => false);

  return wanted && !seen ? <WelcomeScreen /> : null;
}

function WelcomeScreen() {
  const { loading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [progress, setProgress] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const authLoadingRef = useRef(authLoading);
  const isExitingRef = useRef(false);

  // Keep authLoadingRef in sync with the latest state
  useEffect(() => {
    authLoadingRef.current = authLoading;
  }, [authLoading]);

  useEffect(() => {
    // Check for reduced motion preference
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mediaQuery.matches);

    const handleMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener("change", handleMotionChange);

    return () => mediaQuery.removeEventListener("change", handleMotionChange);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    // Minimum display time for the loader to ensure a premium entrance experience
    const MIN_LOAD_TIME = 1500;
    const startTime = Date.now();

    // Context for cleanup
    const ctx = gsap.context(() => {
      // 1. Entrance Sequence
      tlRef.current = gsap.timeline();

      // Simple fade if reduced motion
      if (reducedMotion) {
        tlRef.current
          .to(".noor-loader-pattern", { opacity: 1, duration: 0.5 })
          .to(".noor-loader-brand, .noor-loader-arch, .noor-loader-progress-container, .noor-loader-lantern, .noor-loader-3d-wrapper", {
            opacity: 1,
            duration: 0.5,
            stagger: 0.1,
          });
      } else {
        tlRef.current
          // Background pattern softly appears
          .to(".noor-loader-pattern", { opacity: 1, duration: 0.8, ease: "power2.inOut" })
          // Mosque arch fades upward
          .fromTo(".noor-loader-arch", 
            { opacity: 0, y: 30 }, 
            { opacity: 0.15, y: 0, duration: 1, ease: "power3.out" }, 
            "-=0.4"
          )
          // 3D wrapper appears
          .fromTo(".noor-loader-3d-wrapper",
            { opacity: 0, scale: 0.8 },
            { opacity: 1, scale: 1, duration: 1.2, ease: "power2.out" },
            "-=0.8"
          )
          // NOOR branding fades in with slight scale
          .fromTo(".noor-loader-brand",
            { opacity: 0, scale: 0.95, y: 10 },
            { opacity: 1, scale: 1, y: 0, duration: 0.8, ease: "power3.out" },
            "-=0.6"
          )
          // Loading indicator appears
          .fromTo(".noor-loader-progress-container",
            { opacity: 0 },
            { opacity: 1, duration: 0.5 },
            "-=0.4"
          )
          // Lantern glow begins
          .fromTo(".noor-loader-lantern",
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" },
            "-=0.4"
          );
      }
    }, containerRef);

    // Simulate progress smoothly while waiting for document ready + auth verification
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        // While auth check is pending, asymptotically approach up to 90%
        const ceiling = !authLoadingRef.current ? 98 : 90;
        if (prev >= ceiling) return prev;
        const remaining = ceiling - prev;
        return prev + Math.max(0.4, remaining * 0.1);
      });
    }, 80);

    const exitLoader = () => {
      if (isExitingRef.current) return;
      isExitingRef.current = true;

      clearInterval(progressInterval);
      setProgress(100);

      // 2. Exit Sequence
      if (tlRef.current) {
        // Pause any ongoing entrance and kill it
        tlRef.current.kill();
      }

      gsap.to(containerRef.current, {
        opacity: 0,
        scale: reducedMotion ? 1 : 1.05,
        duration: 0.6,
        ease: "power2.inOut",
        onComplete: () => {
          try {
            sessionStorage.setItem(SEEN_KEY, "1");
          } catch {
            // Storage can be blocked; the screen is then shown again next time.
          }
          setIsLoading(false);
        },
      });
    };

    const checkReadyStatus = () => {
      if (isExitingRef.current) return;
      const timeElapsed = Date.now() - startTime;
      const isReady = document.readyState === "complete";
      const authSettled = !authLoadingRef.current;

      if (isReady && authSettled && timeElapsed >= MIN_LOAD_TIME) {
        exitLoader();
      } else {
        // Keep checking every 60ms until document is complete, auth has settled, and minimum display time elapsed
        readyTimer = setTimeout(checkReadyStatus, 60);
      }
    };

    // Not held until the entrance animation ends: a page that is ready is shown.
    let readyTimer = setTimeout(checkReadyStatus, MIN_LOAD_TIME);

    // Failsafe: if something goes wrong, force exit after 6 seconds
    const failsafe = setTimeout(() => {
      exitLoader();
    }, 6000);

    return () => {
      ctx.revert();
      clearInterval(progressInterval);
      clearTimeout(readyTimer);
      clearTimeout(failsafe);
    };
  }, [reducedMotion]);

  if (!isLoading) return null;

  return (
    <div ref={containerRef} className="noor-loader-container" aria-live="polite" aria-busy="true">
      <div className="noor-loader-pattern" />
      
      <div className="noor-loader-content">
        {/* Subtle background arch silhouette */}
        <div className="noor-loader-arch">
          <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M50 0 C70 30, 90 40, 90 100 L10 100 C10 40, 30 30, 50 0 Z" fill="url(#archGlow)" />
            <defs>
              <linearGradient id="archGlow" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
                <stop stopColor="#c79a45" stopOpacity="0.8" />
                <stop offset="1" stopColor="#c79a45" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* 3D Scene Layer */}
        <div className="noor-loader-3d-wrapper">
          <NoorLoaderScene />
        </div>

        {/* Branding Layer */}
        <div className="noor-loader-brand">
          <h1 className="noor-loader-title">{siteConfig.name.toUpperCase()}</h1>
          <p className="noor-loader-subtitle">A Place of Worship, Learning & Community</p>
        </div>

        {/* Progress Layer */}
        <div className="noor-loader-progress-container">
          <span className="noor-loader-progress-text">LOADING... {Math.round(progress)}%</span>
          <div className="noor-loader-progress-track">
            <div 
              className="noor-loader-progress-bar" 
              style={{ width: `${progress}%`, transition: "width 0.2s ease-out" }}
            >
              <div className="noor-loader-progress-head" />
            </div>
          </div>
        </div>

        {/* Lantern Layer */}
        <div className="noor-loader-lantern">
          <svg viewBox="0 0 32 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Simple elegant lantern shape */}
            <path d="M16 0 L20 6 L18 10 L24 24 L20 48 L22 52 L16 64 L10 52 L12 48 L8 24 L14 10 L12 6 Z" stroke="#c79a45" strokeWidth="1" fill="rgba(199, 154, 69, 0.1)" />
            <circle cx="16" cy="32" r="4" fill="#c79a45" opacity="0.6" />
          </svg>
        </div>
      </div>
    </div>
  );
}
