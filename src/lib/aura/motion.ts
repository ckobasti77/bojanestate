"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Page motion (docs/design/DESIGN.md › Site › Motion). Seconds, GSAP eases. */
export const MOTION = {
  entrance: 0.9,
  entranceMedia: 1.6,
  reveal: 0.6,
  stagger: 0.08,
  y: 24,
  ease: "power3.out",
  start: "top 85%",
} as const;

/** Everything that moves goes inside this query; reduced motion keeps the server-rendered state. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export { gsap, ScrollTrigger, useGSAP };
