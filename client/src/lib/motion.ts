import type { Variants } from 'framer-motion';

export const easeOutQuart: [number, number, number, number] = [0.23, 1, 0.32, 1];
export const easeOutExpo: [number, number, number, number] = [0.86, 0, 0.07, 1];
export const easeSnap: [number, number, number, number] = [0.2, 0.8, 0.2, 1];
export const easeTheater: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 48 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 1, ease: easeTheater },
  },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.7, ease: easeOutQuart } },
};

export const blurIn: Variants = {
  hidden: { opacity: 0, filter: 'blur(18px)', y: 24, scale: 0.98 },
  visible: {
    opacity: 1,
    filter: 'blur(0px)',
    y: 0,
    scale: 1,
    transition: { duration: 1, ease: easeOutExpo },
  },
};

export const stagger: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.1, delayChildren: 0.12 },
  },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.7, ease: easeSnap },
  },
};

export const clipReveal: Variants = {
  hidden: { clipPath: 'inset(0 0 100% 0)', y: 24 },
  visible: {
    clipPath: 'inset(0 0 0% 0)',
    y: 0,
    transition: { duration: 0.9, ease: easeTheater },
  },
};

export const letterStagger: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.035, delayChildren: 0.15 },
  },
};

export const letterItem: Variants = {
  hidden: { y: '110%', rotate: 6, opacity: 0 },
  visible: {
    y: '0%',
    rotate: 0,
    opacity: 1,
    transition: { duration: 0.7, ease: easeTheater },
  },
};
