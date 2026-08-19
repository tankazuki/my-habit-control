"use client";

import { useState, type ChangeEvent } from "react";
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
import type { NutritionRecord } from "@/lib/schema";
import { cn } from "@/lib/utils";

type NutritionValues = Omit<NutritionRecord, "logged">;
type NumericFieldKey = keyof NutritionValues;

interface NutritionCardProps {
  record: NutritionRecord;
  streak: number;
  onSave: (values: NutritionValues) => void;
}

function toFieldStrings(record: NutritionRecord): Record<NumericFieldKey, string> {
  return {
    calories_intake: record.calories_intake?.toString() ?? "",
    protein_g: record.protein_g?.toString() ?? "",
    fat_g: record.fat_g?.toString() ?? "",
    carb_g: record.carb_g?.toString() ?? "",
  };
}

/**
 * 食事・栄養カード（数値入力のみ、ワンタップ済/未はない）。
 * カード全体がダイアログトリガーになっており、保存すると logged が true になる。
 */
export function NutritionCard({ record, streak, onSave }: NutritionCardProps) {
  const category = getCategory("nutrition");
  const Icon = category.icon;
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<NumericFieldKey, string>>(() => toFieldStrings(record));

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setValues(toFieldStrings(record));
    }
  };

  const handleChange = (key: NumericFieldKey) => (event: ChangeEvent<HTMLInputElement>) => {
    setValues((prev) => ({ ...prev, [key]: event.target.value }));
  };

  const handleSave = () => {
    const toNumber = (v: string) => (v === "" ? undefined : Number(v));
    onSave({
      calories_intake: toNumber(values.calories_intake),
      protein_g: toNumber(values.protein_g),
      fat_g: toNumber(values.fat_g),
      carb_g: toNumber(values.carb_g),
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        className={cn(
          "flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors",
          record.logged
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
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{category.label}</span>
          <span className="mt-1 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">🔥{streak}日</Badge>
            {record.logged && (
              <span className="text-xs text-muted-foreground">
                {record.calories_intake ?? "-"}kcal / P{record.protein_g ?? "-"} F{record.fat_g ?? "-"} C
                {record.carb_g ?? "-"}
              </span>
            )}
          </span>
        </span>
        <span
          className={cn(
            buttonVariants({ variant: record.logged ? "secondary" : "outline", size: "sm" }),
            "pointer-events-none shrink-0"
          )}
        >
          {record.logged ? "編集" : "記録する"}
        </span>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>食事・栄養の記録</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="calories-intake">摂取カロリー (kcal)</Label>
            <Input
              id="calories-intake"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={values.calories_intake}
              onChange={handleChange("calories_intake")}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="protein-g">P (g)</Label>
              <Input
                id="protein-g"
                type="number"
                inputMode="decimal"
                min={0}
                step={0.1}
                value={values.protein_g}
                onChange={handleChange("protein_g")}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="fat-g">F (g)</Label>
              <Input
                id="fat-g"
                type="number"
                inputMode="decimal"
                min={0}
                step={0.1}
                value={values.fat_g}
                onChange={handleChange("fat_g")}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="carb-g">C (g)</Label>
              <Input
                id="carb-g"
                type="number"
                inputMode="decimal"
                min={0}
                step={0.1}
                value={values.carb_g}
                onChange={handleChange("carb_g")}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" onClick={handleSave}>
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
