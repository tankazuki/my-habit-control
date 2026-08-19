import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CATEGORIES } from "@/lib/categories";
import { MOCK_HEATMAP } from "@/lib/mock/dashboardData";
import { MOCK_STREAKS } from "@/lib/mock/streaks";
import { cn } from "@/lib/utils";
import { GoalProgressCard } from "./GoalProgressCard";
import { HeatmapCalendar } from "./HeatmapCalendar";
import { PfcDonutChart } from "./PfcDonutChart";
import { PfcWeeklyChart } from "./PfcWeeklyChart";
import { StreakSummaryGrid } from "./StreakSummaryGrid";
import { SummaryCard } from "./SummaryCard";

/**
 * ダッシュボード画面（モック）。Drive APIへの読み書きは一切行わず、
 * ダミーデータのみで可視化レイアウトを確認するための画面。
 */
export function DashboardScreen() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-6">
      <div>
        <h1 className="text-lg font-semibold">ダッシュボード</h1>
        <p className="text-sm text-muted-foreground">直近の記録状況を振り返る</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-muted-foreground">ストリーク</h2>
        <StreakSummaryGrid />
      </section>

      <GoalProgressCard />

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-muted-foreground">カテゴリ別ヒートマップ（直近35日）</h2>
        <div className="flex flex-col gap-4">
          {CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <Card key={category.id}>
                <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <span
                      className={cn(
                        "flex size-6 items-center justify-center rounded-full",
                        category.color.bgSoft,
                        category.color.text
                      )}
                    >
                      <Icon className="size-3.5" />
                    </span>
                    {category.label}
                  </CardTitle>
                  <Badge variant="secondary">🔥{MOCK_STREAKS[category.id]}日</Badge>
                </CardHeader>
                <CardContent>
                  <HeatmapCalendar categoryId={category.id} days={MOCK_HEATMAP[category.id]} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-muted-foreground">食事・栄養（PFC）</h2>
        <PfcDonutChart />
        <PfcWeeklyChart />
      </section>

      <SummaryCard />
    </div>
  );
}
