"use client";

import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { MOTION } from "@/lib/motion";

export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: MOTION.stagger,
      delayChildren: 0.08,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: MOTION.duration.long, ease: [...MOTION.ease] } },
};

export const slideIn: Variants = {
  hidden: { x: -20, opacity: 0 },
  visible: { x: 0, opacity: 1, transition: { duration: MOTION.duration.interaction, ease: [...MOTION.ease] } },
};

export const scaleIn: Variants = {
  hidden: { scale: 0.95, opacity: 0 },
  visible: { scale: 1, opacity: 1, transition: { duration: MOTION.duration.interaction, ease: [...MOTION.ease] } },
};

// ── PageTransition ──
export interface PageTransitionProps {
  children: React.ReactNode;
}

export function PageTransition({ children }: PageTransitionProps) {
  const reduceMotion = useReducedMotion();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={false}
        animate="visible"
        exit="hidden"
        variants={fadeIn}
        transition={{ duration: reduceMotion ? 0 : MOTION.duration.interaction, ease: [...MOTION.ease] }}
        className="relative min-h-full"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

// ── AnimatedSection ──
export interface AnimatedSectionProps {
  children: React.ReactNode;
  className?: string;
  variants?: Variants;
}

export function AnimatedSection({
  children,
  className,
  variants = fadeInUp,
}: AnimatedSectionProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={false}
      whileInView={reduceMotion ? undefined : "visible"}
      animate={reduceMotion ? "visible" : undefined}
      viewport={{ once: true, margin: "-48px 0px" }}
      variants={variants}
      transition={{ duration: reduceMotion ? 0 : MOTION.duration.long, ease: [...MOTION.ease] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ── AnimatedCard ──
export interface AnimatedCardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

export function AnimatedCard({ children, className, hover = false }: AnimatedCardProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      whileHover={hover && !reduceMotion ? { y: -3, transition: { duration: MOTION.duration.hover } } : undefined}
      whileTap={hover && !reduceMotion ? { scale: 0.99 } : undefined}
      transition={{ duration: reduceMotion ? 0 : MOTION.duration.interaction, ease: [...MOTION.ease] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ── AnimatedButton ──
interface AnimatedButtonProps {
  children: React.ReactNode;
  isLoading?: boolean;
  className?: string;
  onClick?: () => void;
}

export function AnimatedButton({
  children,
  isLoading,
  className,
  onClick,
}: AnimatedButtonProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.button
      whileHover={!isLoading && !reduceMotion ? { scale: 1.02 } : undefined}
      whileTap={!isLoading && !reduceMotion ? { scale: 0.98 } : undefined}
      disabled={isLoading}
      transition={{ duration: MOTION.duration.interaction, ease: [...MOTION.ease] }}
      onClick={onClick}
      className={`relative overflow-hidden ${className ?? ""}`}
    >
      {isLoading ? (
        <span className="flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="visually-hidden">Loading...</span>
        </span>
      ) : (
        children
      )}
    </motion.button>
  );
}

// ── StaggerContainer ──
export interface StaggerContainerProps {
  children: React.ReactNode;
  className?: string;
}

export function StaggerContainer({ children, className }: StaggerContainerProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={false}
      animate="visible"
      variants={reduceMotion ? { hidden: {}, visible: { opacity: 1, transition: { staggerChildren: 0, delayChildren: 0 } } } : staggerContainer}
      transition={{ duration: reduceMotion ? 0 : MOTION.duration.entrance, staggerChildren: reduceMotion ? 0 : MOTION.stagger, delayChildren: reduceMotion ? 0 : 0.04 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ── StaggerItem ──
export interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export function StaggerItem({ children, className, delay }: StaggerItemProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={false}
      animate="visible"
      variants={reduceMotion ? { hidden: {}, visible: { opacity: 1, y: 0, transition: { duration: 0 } } } : staggerItem}
      transition={{ delay: reduceMotion ? 0 : delay ?? 0, duration: reduceMotion ? 0 : MOTION.duration.entrance, ease: [...MOTION.ease] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ── AnimatedModal ──
export interface AnimatedModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export function AnimatedModal({ isOpen, onClose, children, className }: AnimatedModalProps) {
  const reduceMotion = useReducedMotion();
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={false}
            animate="visible"
            exit="hidden"
            transition={{ duration: reduceMotion ? 0 : MOTION.duration.interaction }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[600] flex items-center justify-center p-4"
            onClick={onClose}
          />
          <motion.div
            initial={false}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: reduceMotion ? 0 : MOTION.duration.interaction, ease: [...MOTION.ease] }}
            className={`relative w-full max-w-lg bg-white rounded-card border border-[var(--color-rule)] shadow-card p-6 z-[601] ${className ?? ""}`}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
