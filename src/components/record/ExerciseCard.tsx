"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getCategory } from "@/lib/categories";
import type { ExerciseRecord } from "@/lib/schema";
import { cn } from "@/lib/utils";

type ExerciseValues = Pick<ExerciseRecord, "running_distance_km" | "calories_burned">;

interface ExerciseCardProps {
  record: ExerciseRecord;
  streak: number;
  onToggleDone: () => void;
  onSaveValues: (values: ExerciseValues) => void;
}

/**
 * 運動・フィットネスカード（ワンタップ済/未 + 数値入力の併用）。
 * 済/未は右側の丸ボタンでトグル、走行距離/消費カロリーは鉛筆ボタンからダイアログで入力する。
 */
export function ExerciseCard({ record, streak, onToggleDone, onSaveValues }: ExerciseCardProps) {
  const category = getCategory("exercise");
  const Icon = category.icon;
  const [open, setOpen] = useState(false);
  const [distance, setDistance] = useState(record.running_distance_km?.toString() ?? "");
  const [calories, setCalories] = useState(record.calories_burned?.toString() ?? "");

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setDistance(record.running_distance_km?.toString() ?? "");
      setCalories(record.calories_burned?.toString() ?? "");
    }
  };

  const handleSave = () => {
    onSaveValues({
      running_distance_km: distance === "" ? undefined : Number(distance),
      calories_burned: calories === "" ? undefined : Number(calories),
    });
    setOpen(false);
  };

  const hasValues = record.running_distance_km !== undefined || record.calories_burned !== undefined;

  return (
    <div
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border p-4 transition-colors",
        record.done
          ? cn(category.color.bgSoft, category.color.border)
          : "border-border bg-card"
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

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{category.label}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">🔥{streak}日</Badge>
          {hasValues && (
            <span className="text-xs text-muted-foreground">
              {record.running_distance_km !== undefined ? `${record.running_distance_km}km` : "-"}
              {" / "}
              {record.calories_burned !== undefined ? `${record.calories_burned}kcal` : "-"}
            </span>
          )}
        </div>
      </div>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger
          className={cn(buttonVariants({ variant: "outline", size: "icon-sm" }))}
          aria-label="運動の数値を入力"
        >
          <Pencil className="size-3.5" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>運動の記録</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="running-distance">走行距離 (km)</Label>
              <Input
                id="running-distance"
                type="number"
                inputMode="decimal"
                min={0}
                step={0.1}
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="calories-burned">消費カロリー (kcal)</Label>
              <Input
                id="calories-burned"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" onClick={handleSave}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <motion.button
        type="button"
        onClick={onToggleDone}
        whileTap={{ scale: 0.9 }}
        aria-pressed={record.done}
        aria-label="運動 済/未を切り替え"
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          record.done
            ? cn(category.color.bg, "border-transparent text-white")
            : "border-border text-transparent"
        )}
      >
        <Check className="size-4" />
      </motion.button>
    </div>
  );
}
