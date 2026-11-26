import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { weeklyData, monthlyData } from "./model";
import { useTaskFlow } from "./store";
export function ProductivityChart({
  offset = 0,
  monthly = false,
}: {
  offset?: number;
  monthly?: boolean;
}) {
  const app = useTaskFlow();
  const now = new Date();
  now.setDate(now.getDate() + offset);
  const data = monthly
    ? monthlyData(app.tasks, now)
    : weeklyData(app.tasks, now, app.preferences.weekStart);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 5, right: 16, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false} />
        <XAxis
          dataKey="name"
          axisLine={false}
          tickLine={false}
          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
          dy={10}
        />
        <YAxis
          allowDecimals={false}
          axisLine={false}
          tickLine={false}
          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
          domain={[0, "auto"]}
        />
        <Tooltip
          contentStyle={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 6,
            color: "var(--foreground)",
            fontSize: 11,
          }}
        />
        <Area
          isAnimationActive={false}
          name="Pending"
          type="monotone"
          dataKey="pending"
          stroke="var(--muted-foreground)"
          strokeWidth={1.5}
          strokeDasharray="4 4"
          fill="var(--muted-foreground)"
          fillOpacity={0.02}
        />
        <Area
          isAnimationActive={false}
          name="Completed"
          type="monotone"
          dataKey="completed"
          stroke="var(--primary)"
          strokeWidth={2.5}
          fill="var(--primary)"
          fillOpacity={0.1}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
const colorTokens = [
  "var(--primary)",
  "var(--info)",
  "var(--warning)",
  "var(--destructive)",
  "var(--mint)",
  "var(--muted-foreground)",
];
export function DistributionChart({ category = false }: { category?: boolean }) {
  const app = useTaskFlow();
  const labels = category ? app.categories : ["Low", "Medium", "High", "Urgent"];
  const data = labels.map((name) => ({
    name,
    count: app.tasks.filter((t) => (category ? t.category : t.priority) === name).length,
  }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: -20, right: 10, top: 10, bottom: 10 }}>
        <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 5" />
        <XAxis
          dataKey="name"
          axisLine={false}
          tickLine={false}
          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
        />
        <YAxis
          allowDecimals={false}
          axisLine={false}
          tickLine={false}
          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
        />
        <Tooltip
          cursor={{ fill: "var(--secondary)" }}
          contentStyle={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            color: "var(--foreground)",
            fontSize: 11,
          }}
        />
        <Bar
          isAnimationActive={false}
          dataKey="count"
          name="Tasks"
          radius={[4, 4, 0, 0]}
          maxBarSize={36}
        >
          {data.map((d, i) => (
            <Cell key={d.name} fill={colorTokens[i % colorTokens.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
export function CompletionChart() {
  const app = useTaskFlow();
  const completed = app.tasks.filter((t) => t.status === "Completed").length;
  const data = [
    { name: "Completed", count: completed },
    { name: "Pending", count: app.tasks.length - completed },
  ];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          isAnimationActive={false}
          data={data}
          dataKey="count"
          innerRadius={60}
          outerRadius={83}
          paddingAngle={4}
          stroke="none"
        >
          {data.map((d, i) => (
            <Cell key={d.name} fill={i ? "var(--secondary)" : "var(--primary)"} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            fontSize: 11,
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
