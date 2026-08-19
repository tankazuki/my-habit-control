"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PFC_COLORS } from "@/lib/categories";
import { MOCK_TODAY_PFC } from "@/lib/mock/dashboardData";

/** src/lib/categories.ts で一元管理しているPFC専用配色を使う（--chart-1〜5は他画面にも波及するため使わない）。 */
const PFC_CHART_COLORS = [PFC_COLORS.protein.value, PFC_COLORS.fat.value, PFC_COLORS.carb.value] as const;

const PFC_DATA = [
  { name: "たんぱく質", value: MOCK_TODAY_PFC.protein_g },
  { name: "脂質", value: MOCK_TODAY_PFC.fat_g },
  { name: "炭水化物", value: MOCK_TODAY_PFC.carb_g },
] as const;

/** 今日のPFC内訳ドーナツチャート（要件定義 §9）。 */
export function PfcDonutChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>今日のPFC内訳</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4">
          <div className="h-40 w-40 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[...PFC_DATA]}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={2}
                >
                  {PFC_DATA.map((entry, index) => (
                    <Cell key={entry.name} fill={PFC_CHART_COLORS[index % PFC_CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value}g`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-1 flex-col gap-2 text-sm">
            {PFC_DATA.map((entry, index) => (
              <div key={entry.name} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: PFC_CHART_COLORS[index % PFC_CHART_COLORS.length] }}
                  />
                  {entry.name}
                </span>
                <span className="tabular-nums text-muted-foreground">{entry.value}g</span>
              </div>
            ))}
            <p className="mt-1 text-xs text-muted-foreground">
              摂取カロリー {MOCK_TODAY_PFC.calories_intake}kcal
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
