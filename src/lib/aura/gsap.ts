"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

/**
 * The one place GSAP plugins are registered (gsap-plugins skill: register once, at app level,
 * before the first useGSAP). Client components import gsap, ScrollTrigger and useGSAP from here;
 * timings come from `src/lib/aura/motion.ts`.
 */
if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger, useGSAP);

export { gsap, ScrollTrigger, useGSAP };
