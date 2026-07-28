import { motion, type HTMLMotionProps } from 'framer-motion';
import { blurIn, fadeUp, stagger } from '@/lib/motion';
import { cn } from '@/lib/utils';

export function FadeIn({
  className,
  children,
  delay = 0,
  ...props
}: HTMLMotionProps<'div'> & { delay?: number }) {
  return (
    <motion.div
      className={cn(className)}
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-10%' }}
      transition={{ delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function BlurIn({ className, children, ...props }: HTMLMotionProps<'div'>) {
  return (
    <motion.div
      className={cn(className)}
      variants={blurIn}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-10%' }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({ className, children, ...props }: HTMLMotionProps<'div'>) {
  return (
    <motion.div
      className={cn(className)}
      variants={stagger}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-10%' }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ className, children, ...props }: HTMLMotionProps<'div'>) {
  return (
    <motion.div className={cn(className)} variants={fadeUp} {...props}>
      {children}
    </motion.div>
  );
}
