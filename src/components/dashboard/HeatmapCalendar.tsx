import { getCategory, type CategoryId } from "@/lib/categories";
import type { HeatmapDay } from "@/lib/mock/dashboardData";
import { cn } from "@/lib/utils";

interface HeatmapCalendarProps {
  categoryId: CategoryId;
  days: readonly HeatmapDay[];
}

/**
 * カテゴリ別ヒートマップカレンダー（GitHub風の日別マス目）。
 * カテゴリの固定配色（src/lib/categories.ts）を記録あり日のマスに使う。
 */
export function HeatmapCalendar({ categoryId, days }: HeatmapCalendarProps) {
  const category = getCategory(categoryId);

  return (
    <div className="grid grid-cols-7 gap-1">
      {days.map((day) => (
        <div
          key={day.date}
          title={`${day.date}: ${day.done ? "記録あり" : "記録なし"}`}
          className={cn("aspect-square rounded-sm", day.done ? category.color.bg : "bg-muted")}
        />
      ))}
    </div>
  );
}
