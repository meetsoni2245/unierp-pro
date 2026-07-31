import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  PieChart,
  Pie
} from "recharts";

interface MonthlyData {
  name: string;
  value: number;
}

interface DepartmentData {
  name: string;
  value: number;
}

interface RevenueChartProps {
  monthlyData: MonthlyData[];
  departmentData: DepartmentData[];
  darkMode?: boolean;
}

const COLORS = ["#4F46E5", "#06B6D4", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6"];

export const RevenueChart: React.FC<RevenueChartProps> = ({
  monthlyData,
  departmentData,
  darkMode
}) => {
  const [activeTab, setActiveTab] = React.useState<"collections" | "departments">("collections");

  const formatCurrency = (val: number) => {
    return `₹${val.toLocaleString()}`;
  };

  return (
    <div
      id="revenue-analytical-chart"
      className={`p-6 rounded-2xl border ${darkMode ? "border-white/10 bg-neutral-900" : "border-black/[0.05] bg-white"
        }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-black/[0.04] dark:border-white/5">
        <div>
          <h4 className="text-base font-semibold tracking-tight">Institutional Revenue Streams</h4>
          <p className="text-xs text-gray-500 font-mono mt-0.5">Aggregated ledger distributions across cohorts.</p>
        </div>

        <div className="flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab("collections")}
            type="button"
            className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg transition-all ${activeTab === "collections"
              ? "bg-white text-black shadow-sm dark:bg-neutral-800 dark:text-white"
              : "text-gray-500 hover:text-black dark:hover:text-white"
              }`}
          >
            Monthly Collections
          </button>

          <button
            onClick={() => setActiveTab("departments")}
            type="button"
            className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg transition-all ${activeTab === "departments"
              ? "bg-white text-black shadow-sm dark:bg-neutral-800 dark:text-white"
              : "text-gray-500 hover:text-black dark:hover:text-white"
              }`}
          >
            Departmental Shares
          </button>
        </div>
      </div>

      <div className="h-[280px] w-full">
        {activeTab === "collections" ? (
          monthlyData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs font-mono text-gray-500">
              No collection records mapped.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#ffffff10" : "#00000008"} />
                <XAxis
                  dataKey="name"
                  stroke={darkMode ? "#9ca3af" : "#6B7280"}
                  fontSize={10}
                  fontFamily="monospace"
                  tickLine={false}
                />
                <YAxis
                  stroke={darkMode ? "#9ca3af" : "#6B7280"}
                  fontSize={10}
                  fontFamily="monospace"
                  tickLine={false}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${v / 1000}k` : v}`}
                />
                <Tooltip
                  formatter={(value: any) => [formatCurrency(Number(value)), "Revenue"]}
                  contentStyle={{
                    backgroundColor: darkMode ? "#171717" : "#ffffff",
                    borderColor: darkMode ? "#262626" : "#e5e7eb",
                    borderRadius: "12px",
                    fontFamily: "monospace",
                    fontSize: "12px"
                  }}
                />
                <Bar dataKey="value" fill="#4F46E5" radius={[6, 6, 0, 0]}>
                  {monthlyData.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )
        ) : departmentData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs font-mono text-gray-500">
            No department fee data calculated.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full items-center">
            <div className="h-full w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={departmentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {departmentData.map((entry, index) => (
                      <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any) => [formatCurrency(Number(value)), "Revenue"]}
                    contentStyle={{
                      backgroundColor: darkMode ? "#171717" : "#ffffff",
                      borderColor: darkMode ? "#262626" : "#e5e7eb",
                      borderRadius: "12px",
                      fontFamily: "monospace",
                      fontSize: "12px"
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-2">
              {departmentData.map((entry, index) => {
                const total = departmentData.reduce((sum, d) => sum + d.value, 0);
                const pct = total > 0 ? Math.round((entry.value / total) * 100) : 0;
                return (
                  <div key={entry.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="font-mono font-medium text-gray-800 dark:text-gray-200">
                        {entry.name}
                      </span>
                    </div>
                    <div className="text-right font-mono text-gray-500">
                      <span>{formatCurrency(entry.value)}</span>
                      <span className="text-[10px] ml-1.5 text-gray-400">({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
