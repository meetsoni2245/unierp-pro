import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from "recharts";
import { TrendingUp, Percent, ShieldAlert } from "lucide-react";

const EMPTY_ENROLLMENT_PROJECTIONS: ForecastChartProps["enrollmentProjections"] = [];
const EMPTY_DEPARTMENT_RISKS: ForecastChartProps["departmentRisks"] = [];
const EMPTY_PASS_RATE_PREDICTIONS: ForecastChartProps["passRatePredictions"] = [];

interface EnrollmentProj {
  semesterLabel: string;
  projectedNewRegistrants: number;
  growthTrend: string;
}

interface DeptRisk {
  departmentName: string;
  riskScore: number;
  priorityLevel: string;
}

interface PassRatePred {
  courseCode: string;
  courseName: string;
  passRatePercentage: number;
}

interface ForecastChartProps {
  enrollmentProjections?: EnrollmentProj[];
  departmentRisks?: DeptRisk[];
  passRatePredictions?: PassRatePred[];
  mode: "admin_enrollment" | "admin_risk" | "faculty_pass_rates";
  darkMode?: boolean;
}

const COLORS = ["#007AFF", "#34C759", "#AF52DE", "#FF9500", "#FF3B30", "#5AC8FA"];

export const ForecastChart: React.FC<ForecastChartProps> = ({
  enrollmentProjections = EMPTY_ENROLLMENT_PROJECTIONS,
  departmentRisks = EMPTY_DEPARTMENT_RISKS,
  passRatePredictions = EMPTY_PASS_RATE_PREDICTIONS,
  mode,
  darkMode = false,
}) => {
  return (
    <div className={`p-6 rounded-3xl border transition-all ${darkMode
      ? "bg-[#1C1C1E] border-white/10 text-white"
      : "bg-white border-[#E5E5EA] text-black"
      }`}>
      {mode === "admin_enrollment" && (
        <>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xs font-semibold text-[#86868B] uppercase tracking-wider">AI Enrollment Projection Models</h3>
              <h2 className="text-lg font-bold flex items-center gap-2 mt-0.5">
                <TrendingUp className="text-[#007AFF]" size={20} />
                Strategic Registration Forecast
              </h2>
            </div>
          </div>
          <div className="h-[280px] w-full">
            {enrollmentProjections.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#86868B] italic">No forecast vectors generated.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={enrollmentProjections} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorEnrolls" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#007AFF" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#007AFF" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#ffffff10" : "#00000008"} />
                  <XAxis
                    dataKey="semesterLabel"
                    stroke={darkMode ? "#86868B" : "#8E8E93"}
                    fontSize={11}
                    tickLine={false}
                  />
                  <YAxis
                    stroke={darkMode ? "#86868B" : "#8E8E93"}
                    fontSize={11}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: darkMode ? "#1C1C1E" : "#FFFFFF",
                      borderColor: darkMode ? "rgba(255,255,255,0.1)" : "#E5E5EA",
                      borderRadius: "16px",
                      fontSize: "12px",
                      color: darkMode ? "#FFFFFF" : "#000000"
                    }}
                  />
                  <Area type="monotone" dataKey="projectedNewRegistrants" name="Predicted Intake" stroke="#007AFF" strokeWidth={2.5} fillOpacity={1} fill="url(#colorEnrolls)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </>
      )}

      {mode === "admin_risk" && (
        <>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xs font-semibold text-[#86868B] uppercase tracking-wider">Predictive Vulnerability Risk Index</h3>
              <h2 className="text-lg font-bold flex items-center gap-2 mt-0.5">
                <ShieldAlert className="text-[#FF3B30]" size={20} />
                Department Risk Distribution
              </h2>
            </div>
          </div>
          <div className="h-[280px] w-full">
            {departmentRisks.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#86868B] italic">Calculating departmental vectors...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentRisks} layout="vertical" margin={{ top: 10, right: 10, left: 40, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#ffffff10" : "#00000008"} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    stroke={darkMode ? "#86868B" : "#8E8E93"}
                    fontSize={11}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="departmentName"
                    stroke={darkMode ? "#86868B" : "#8E8E93"}
                    fontSize={11}
                    tickLine={false}
                    width={100}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: darkMode ? "#1C1C1E" : "#FFFFFF",
                      borderColor: darkMode ? "rgba(255,255,255,0.1)" : "#E5E5EA",
                      borderRadius: "16px",
                      fontSize: "12px",
                      color: darkMode ? "#FFFFFF" : "#000000"
                    }}
                  />
                  <Bar dataKey="riskScore" name="Predictive Risk Level (%)" barSize={12} radius={[0, 6, 6, 0]}>
                    {departmentRisks.map((entry) => (
                      <Cell key={`${entry.departmentName}-${entry.riskScore}`} fill={entry.riskScore > 35 ? "#FF3B30" : entry.riskScore > 15 ? "#FF9500" : "#34C759"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </>
      )}

      {mode === "faculty_pass_rates" && (
        <>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xs font-semibold text-[#86868B] uppercase tracking-wider">AI Grading Predictor</h3>
              <h2 className="text-lg font-bold flex items-center gap-2 mt-0.5">
                <Percent className="text-[#34C759]" size={20} />
                Predicted Pass Rates
              </h2>
            </div>
          </div>
          <div className="h-[280px] w-full">
            {passRatePredictions.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#86868B] italic">No course lists found.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={passRatePredictions} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#ffffff10" : "#00000008"} />
                  <XAxis
                    dataKey="courseCode"
                    stroke={darkMode ? "#86868B" : "#8E8E93"}
                    fontSize={11}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    stroke={darkMode ? "#86868B" : "#8E8E93"}
                    fontSize={11}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: darkMode ? "#1C1C1E" : "#FFFFFF",
                      borderColor: darkMode ? "rgba(255,255,255,0.1)" : "#E5E5EA",
                      borderRadius: "16px",
                      fontSize: "12px",
                      color: darkMode ? "#FFFFFF" : "#000000"
                    }}
                  />
                  <Bar dataKey="passRatePercentage" name="Predicted Pass %" barSize={16} radius={[6, 6, 0, 0]}>
                    {passRatePredictions.map((entry, index) => (
                      <Cell key={`${entry.courseCode}-${entry.courseName}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </>
      )}
    </div>
  );
};
