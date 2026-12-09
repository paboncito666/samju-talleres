"use client";

import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const axisTick = { fontSize: 11, fill: "var(--muted)" };
const tooltipStyle = {
  backgroundColor: "var(--surface)",
  border: "1px solid var(--line)",
  borderRadius: 12,
  boxShadow: "0 12px 30px -18px rgba(27,54,42,0.35)",
  color: "var(--ink)",
};

function shortenLabel(value: string) {
  return value.length > 18 ? `${value.slice(0, 17)}…` : value;
}

export function DashboardCharts({
  byStatus,
  byMechanic,
}: {
  byStatus: { name: string; total: number; color: string }[];
  byMechanic: { name: string; total: number }[];
}) {
  const sortedMechanics = [...byMechanic].sort(
    (first, second) => second.total - first.total || first.name.localeCompare(second.name),
  );
  const statusChartHeight = Math.max(260, byStatus.length * 38 + 48);
  const mechanicChartHeight = Math.max(240, sortedMechanics.length * 42 + 48);
  const activeOrders = sortedMechanics.reduce((sum, mechanic) => sum + mechanic.total, 0);

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-2">
      <ChartCard
        description="Distribución de órdenes registradas en el taller."
        meta={`${byStatus.reduce((sum, status) => sum + status.total, 0)} órdenes`}
        title="Órdenes por estado"
      >
        <div className="h-full min-w-0" style={{ height: statusChartHeight }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              accessibilityLayer
              data={byStatus}
              layout="vertical"
              margin={{ left: 0, right: 24, top: 8, bottom: 4 }}
              barCategoryGap={10}
            >
              <CartesianGrid stroke="var(--line)" strokeDasharray="3 5" horizontal={false} />
              <XAxis
                type="number"
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={axisTick}
                domain={[0, "dataMax + 1"]}
              />
              <YAxis
                type="category"
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={axisTick}
                tickFormatter={shortenLabel}
                width={126}
              />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--mist)", opacity: 0.6 }} />
              <Bar dataKey="total" name="Órdenes" radius={[0, 7, 7, 0]} maxBarSize={24}>
                <LabelList
                  dataKey="total"
                  position="right"
                  fill="var(--ink)"
                  fontSize={11}
                  fontWeight={600}
                  offset={8}
                />
                {byStatus.map((entry) => (
                  <Cell fill={entry.color} key={entry.name} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard
        description="Órdenes activas asignadas a cada integrante."
        meta={`${sortedMechanics.length} ${sortedMechanics.length === 1 ? "mecánico" : "mecánicos"} · ${activeOrders} órdenes`}
        title="Carga activa por mecánico"
      >
        {sortedMechanics.length === 0 ? (
          <div className="grid min-h-60 place-items-center px-4 text-center">
            <p className="max-w-60 text-sm leading-6 text-muted">
              No hay mecánicos activos para mostrar en este momento.
            </p>
          </div>
        ) : (
          <div className="h-full min-w-0" style={{ height: mechanicChartHeight }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                accessibilityLayer
                data={sortedMechanics}
                layout="vertical"
                margin={{ left: 0, right: 24, top: 8, bottom: 4 }}
                barCategoryGap={12}
              >
                <CartesianGrid stroke="var(--line)" strokeDasharray="3 5" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={axisTick}
                  domain={[0, "dataMax + 1"]}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={axisTick}
                  tickFormatter={shortenLabel}
                  width={126}
                />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--mist)", opacity: 0.6 }} />
                <Bar
                  dataKey="total"
                  name="Órdenes activas"
                  fill="#4f8e71"
                  radius={[0, 7, 7, 0]}
                  maxBarSize={26}
                >
                  <LabelList
                    dataKey="total"
                    position="right"
                    fill="var(--ink)"
                    fontSize={11}
                    fontWeight={600}
                    offset={8}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>
    </div>
  );
}

function ChartCard({
  title,
  description,
  meta,
  children,
}: {
  title: string;
  description: string;
  meta: string;
  children: ReactNode;
}) {
  return (
    <section className="admin-reveal min-w-0 overflow-hidden rounded-3xl border border-line bg-white p-4 shadow-[0_12px_35px_-28px_rgba(37,41,39,0.35)] transition duration-300 hover:shadow-soft sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
        </div>
        <span className="shrink-0 rounded-full border border-line bg-background px-2.5 py-1 text-xs font-medium text-muted">
          {meta}
        </span>
      </header>
      <div className="mt-4 min-w-0 rounded-2xl bg-background/70 px-1 py-3 sm:px-2">
        {children}
      </div>
    </section>
  );
}
