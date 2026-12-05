import { motion } from "motion/react";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { cn } from "@/lib/utils";

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.25 } },
};

interface SectionLayoutProps {
  id?: string;
  title: string;
  fullWidth?: boolean;
  description: string;
  className?: string;
  children: React.ReactNode;
}

export default function SectionLayout({
  id,
  title,
  description,
  fullWidth = false,
  className,
  children,
}: SectionLayoutProps) {
  return (
    <motion.section
      id={id}
      className={cn("scroll-mt-14 space-y-8 pt-10 md:scroll-mt-0")}
      variants={containerVariants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: "some" }}
    >
      <ScrollReveal className="container mx-auto space-y-2" amount={0.6}>
        <h2 className="text-3xl font-bold">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
      </ScrollReveal>
      <motion.div
        variants={itemVariants}
        className={cn(
          fullWidth
            ? "container mx-auto max-w-[85vw] md:max-w-[calc(100vw-(var(--sidebar-width)*1.5))] w-full"
            : "container mx-auto",
          className,
        )}
      >
        {children}
      </motion.div>
    </motion.section>
  );
}
