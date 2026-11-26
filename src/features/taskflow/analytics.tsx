import { useState } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import { StatsOverview } from "./dashboard";
import { useTaskFlow } from "./store";
import { ProductivityChart, DistributionChart, CompletionChart } from "./charts";
export function AnalyticsPage() {
  const app = useTaskFlow();
  const [period, setPeriod] = useState("Weekly");
  const completed = app.tasks.filter((t) => t.status === "Completed").length;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow mb-3">Small wins. Real progress.</div>
          <h1>Analytics</h1>
          <p>A fresh perspective on your productivity.</p>
        </div>
        <ChartNoAxesCombined className="text-primary" size={28} />
      </div>
      <StatsOverview />
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Productivity over time</h2>
              <p>Completed and pending tasks by period.</p>
            </div>
            <select
              aria-label="Analytics period"
              className="w-auto text-xs"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option>Weekly</option>
              <option>Monthly</option>
            </select>
          </div>
          <div className="chart-wrap h-64">
            <ProductivityChart monthly={period === "Monthly"} />
          </div>
          <div className="chart-footer">
            <span className="legend">
              <span className="legend-dot" />
              Completed
            </span>
            <span className="legend">
              <span className="legend-dot pending" />
              Pending
            </span>
          </div>
        </section>
        <section className="panel">
          <div className="panel-header">
            <h2>Task completion</h2>
            <span className="text-xs text-primary">
              {app.tasks.length ? Math.round((completed / app.tasks.length) * 100) : 0}%
            </span>
          </div>
          <div className="h-52">
            <CompletionChart />
          </div>
          <div className="chart-footer justify-center">
            <span>
              Completed<strong>{completed}</strong>
            </span>
            <span>
              Pending<strong>{app.tasks.length - completed}</strong>
            </span>
          </div>
        </section>
        <section className="panel">
          <div className="panel-header">
            <h2>Category distribution</h2>
            <span className="text-xs text-muted-foreground">
              {app.categories.length} categories
            </span>
          </div>
          <div className="chart-wrap h-64">
            <DistributionChart category />
          </div>
        </section>
        <section className="panel">
          <div className="panel-header">
            <h2>Priority distribution</h2>
            <span className="text-xs text-muted-foreground">All tasks</span>
          </div>
          <div className="chart-wrap h-64">
            <DistributionChart />
          </div>
        </section>
      </div>
    </>
  );
}
