import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MOCK_MONTHLY_SUMMARY, MOCK_WEEKLY_SUMMARY } from "@/lib/mock/dashboardData";

/** 週次/月次サマリーのテキストカード（要件定義 §9）。 */
export function SummaryCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>サマリー</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">今週</p>
          <p>{MOCK_WEEKLY_SUMMARY}</p>
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">今月</p>
          <p>{MOCK_MONTHLY_SUMMARY}</p>
        </div>
      </CardContent>
    </Card>
  );
}
