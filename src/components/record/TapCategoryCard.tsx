"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getCategory, type CategoryId } from "@/lib/categories";
import { cn } from "@/lib/utils";

interface TapCategoryCardProps {
  categoryId: CategoryId;
  done: boolean;
  streak: number;
  onToggle: () => void;
}

/**
 * ワンタップ(済/未)のみのカテゴリ用カード（資格学習・ブログ副業・生活リズム）。
 * カード全体をタップすると done がトグルされる（実データ書き込みはしない）。
 */
export function TapCategoryCard({ categoryId, done, streak, onToggle }: TapCategoryCardProps) {
  const category = getCategory(categoryId);
  const Icon = category.icon;

  return (
    <motion.button
      type="button"
      onClick={onToggle}
      whileTap={{ scale: 0.97 }}
      aria-pressed={done}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors",
        done
          ? cn(category.color.bgSoft, category.color.border)
          : "border-border bg-card hover:bg-muted/50"
      )}
    >
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full",
          category.color.bgSoft,
          category.color.text
        )}
      >
        <Icon className="size-5" />
      </span>
      <span className="flex-1">
        <span className="block text-sm font-medium">{category.label}</span>
        <span className="mt-1 inline-flex">
          <Badge variant="secondary">🔥{streak}日</Badge>
        </span>
      </span>
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          done ? cn(category.color.bg, "border-transparent text-white") : "border-border text-transparent"
        )}
      >
        <Check className="size-4" />
      </span>
    </motion.button>
  );
}
