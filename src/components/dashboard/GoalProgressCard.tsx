import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getCategory } from "@/lib/categories";
import { MOCK_RUNNING_ACTUAL_KM, MOCK_RUNNING_GOAL_KM } from "@/lib/mock/dashboardData";
import { cn } from "@/lib/utils";

/**
 * 走行距離の月間目標に対する進捗バー（要件定義 §5）。
 * Progressの塗り色（[data-slot=progress-indicator]）はshadcnデフォルトの --primary だが、
 * arbitrary variantでカテゴリ色クラスを直接当てることでカテゴリ配色を反映する
 * （--primary自体は他画面にも波及するためスコープ内上書きはしない）。
 */
export function GoalProgressCard() {
  const category = getCategory("exercise");
  const percent = Math.min(100, Math.round((MOCK_RUNNING_ACTUAL_KM / MOCK_RUNNING_GOAL_KM) * 100));

  return (
    <Card>
      <CardHeader>
        <CardTitle>走行距離 月間目標</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <p className="text-2xl font-bold tabular-nums">
            {MOCK_RUNNING_ACTUAL_KM}
            <span className="text-sm font-normal text-muted-foreground"> / {MOCK_RUNNING_GOAL_KM} km</span>
          </p>
          <p className={cn("text-sm font-medium", category.color.text)}>{percent}%</p>
        </div>
        <Progress
          value={percent}
          aria-label="走行距離の月間目標達成率"
          className="[&_[data-slot=progress-indicator]]:bg-category-exercise"
        />
      </CardContent>
    </Card>
  );
}
