"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { layoutSpring } from "@/lib/motion";

interface AnimatedListProps<Item> {
  items: Item[];
  getKey: (item: Item) => string;
  renderItem: (item: Item) => ReactNode;
  className?: string;
  itemClassName?: string;
  as?: "ul" | "div";
}

export function AnimatedList<Item>({ items, getKey, renderItem, className, itemClassName, as = "ul" }: AnimatedListProps<Item>) {
  const reduceMotion = useReducedMotion();
  const List = as === "ul" ? motion.ul : motion.div;
  const Entry = as === "ul" ? motion.li : motion.div;
  return (
    <LayoutGroup>
      <List layout={!reduceMotion} className={className}>
        <AnimatePresence mode="popLayout" initial={false}>
          {items.map((item) => (
            <Entry
              key={getKey(item)}
              layout={!reduceMotion}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={reduceMotion ? { duration: 0 } : layoutSpring}
              className={itemClassName}
            >
              {renderItem(item)}
            </Entry>
          ))}
        </AnimatePresence>
      </List>
    </LayoutGroup>
  );
}
