import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Cursor-reactive field. Idle = frozen. Moves only while the pointer moves. */
export function SignalField({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let moving = false;
    let idleTimer = 0;

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const nodes = Array.from({ length: 36 }, () => ({
      x: Math.random(),
      y: Math.random(),
      bx: 0,
      by: 0,
      r: 1.4 + Math.random() * 1.8,
    }));
    for (const n of nodes) {
      n.bx = n.x;
      n.by = n.y;
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(true);
    };

    const paint = (force = false) => {
      if (!force && !moving) return;
      ctx.clearRect(0, 0, w, h);

      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;

      for (const n of nodes) {
        const dx = mouse.x - n.bx;
        const dy = mouse.y - n.by;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const pull = Math.max(0, 1 - dist / 0.35) * 0.045;
        n.x = n.bx + dx * pull;
        n.y = n.by + dy * pull;

        const px = n.x * w;
        const py = n.y * h;
        ctx.beginPath();
        ctx.fillStyle = dist < 0.22 ? '#ff6a00' : '#c8f5d4';
        ctx.globalAlpha = dist < 0.22 ? 0.7 : 0.28;
        ctx.arc(px, py, n.r, 0, Math.PI * 2);
        ctx.fill();

        if (dist < 0.2) {
          ctx.beginPath();
          ctx.strokeStyle = '#ff6a00';
          ctx.globalAlpha = (1 - dist / 0.2) * 0.35;
          ctx.lineWidth = 1;
          ctx.moveTo(mouse.x * w, mouse.y * h);
          ctx.lineTo(px, py);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      const settled =
        Math.abs(mouse.tx - mouse.x) < 0.0008 && Math.abs(mouse.ty - mouse.y) < 0.0008;
      if (!settled && moving) {
        raf = requestAnimationFrame(() => paint());
      } else {
        moving = false;
      }
    };

    const onMove = (e: PointerEvent) => {
      mouse.tx = e.clientX / window.innerWidth;
      mouse.ty = e.clientY / window.innerHeight;
      moving = true;
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        moving = false;
      }, 120);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => paint());
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(idleTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
      aria-hidden
    />
  );
}

export function KineticTitle({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const words = text.split(' ');
  return (
    <h1 className={cn('font-display uppercase leading-[0.84] tracking-[-0.03em]', className)}>
      {words.map((word, wi) => (
        <span key={`${word}-${wi}`} className="mr-[0.2em] inline-block overflow-hidden align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: '100%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.7, delay: 0.08 + wi * 0.06, ease: [0.16, 1, 0.3, 1] }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

/** Magnetic pull only while hovering / moving over the control. */
export function MagneticButton({
  children,
  className,
  strength = 18,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 300, damping: 24, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 300, damping: 24, mass: 0.4 });
  const transform = useMotionTemplate`translate(${sx}px, ${sy}px)`;

  return (
    <motion.div
      ref={ref}
      className={cn('inline-block will-change-transform', className)}
      style={{ transform }}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const dx = e.clientX - (rect.left + rect.width / 2);
        const dy = e.clientY - (rect.top + rect.height / 2);
        x.set((dx / rect.width) * strength);
        y.set((dy / rect.height) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}
