"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PFC_COLORS } from "@/lib/categories";
import { MOCK_WEEKLY_PFC } from "@/lib/mock/dashboardData";

const chartData = MOCK_WEEKLY_PFC.map((day) => ({
  label: day.date.slice(5).replace("-", "/"),
  たんぱく質: day.protein_g,
  脂質: day.fat_g,
  炭水化物: day.carb_g,
}));

/** 週間PFC推移（日別グラム数の積み上げ棒グラフ、要件定義 §9）。 */
export function PfcWeeklyChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>週間PFC推移</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis fontSize={12} tickLine={false} axisLine={false} unit="g" />
              <Tooltip />
              <Legend />
              <Bar dataKey="たんぱく質" stackId="pfc" fill={PFC_COLORS.protein.value} />
              <Bar dataKey="脂質" stackId="pfc" fill={PFC_COLORS.fat.value} />
              <Bar dataKey="炭水化物" stackId="pfc" fill={PFC_COLORS.carb.value} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
