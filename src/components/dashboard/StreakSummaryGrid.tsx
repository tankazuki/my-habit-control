import { Card, CardContent } from "@/components/ui/card";
import { CATEGORIES } from "@/lib/categories";
import { MOCK_STREAKS } from "@/lib/mock/streaks";
import { cn } from "@/lib/utils";

/** カテゴリ別ストリークを大きな数字で強調表示するグリッド。 */
export function StreakSummaryGrid() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {CATEGORIES.map((category) => {
        const Icon = category.icon;
        return (
          <Card key={category.id} className={cn("border", category.color.border)}>
            <CardContent className="flex flex-col items-center gap-1 py-4">
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-full",
                  category.color.bgSoft,
                  category.color.text
                )}
              >
                <Icon className="size-4" />
              </span>
              <p className={cn("text-3xl font-bold tabular-nums", category.color.text)}>
                {MOCK_STREAKS[category.id]}
              </p>
              <p className="text-center text-xs text-muted-foreground">{category.label}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
