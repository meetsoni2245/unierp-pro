import React from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, Award } from "lucide-react";

interface PerformanceChartProps {
  data: Array<{ semester: string; gpa: number }>;
  darkMode: boolean;
}

export const PerformanceChart: React.FC<PerformanceChartProps> = ({ data, darkMode }) => {
  const roundedGpas = data.map(item => ({
    ...item,
    gpa: parseFloat(item.gpa.toFixed(2))
  }));

  return (
    <div className={`p-6 rounded-[32px] border flex flex-col justify-between gap-4 transition-colors duration-500 h-full ${
      darkMode ? "bg-[#1D1D1F] border-white/10 text-white" : "bg-white border-black/[0.05] shadow-sm text-black"
    }`}>
      <div className="flex justify-between items-start gap-4">
        <div>
          <h3 className="font-bold text-xl tracking-tight flex items-center gap-2">
            <Award className="text-[#0071E3]" size={20} />
            Sessional Grade Matrix Trajectory
          </h3>
          <p className="text-xs text-[#86868B] mt-0.5">Historical GPA analytics tracked semester by semester.</p>
        </div>
        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
          darkMode ? "bg-white/5 text-white" : "bg-black/5 text-black"
        }`}>
          <TrendingUp size={12} className="text-emerald-500" />
          Academic Performance Line
        </div>
      </div>

      <div className="h-64 w-full flex-1 min-h-[220px]">
        {roundedGpas.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <AreaChart data={roundedGpas} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="colorGpaProgression" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0071E3" stopOpacity={0.35}/>
                  <stop offset="95%" stopColor="#0071E3" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" opacity={darkMode ? 0.05 : 0.08} vertical={false} />
              <XAxis 
                dataKey="semester" 
                tickLine={false} 
                axisLine={false}
                style={{ fontSize: 9, fill: '#86868B', fontWeight: 'bold' }} 
              />
              <YAxis 
                tickLine={false} 
                axisLine={false}
                domain={[0, 4.0]}
                ticks={[0, 1.0, 2.0, 3.0, 4.0]}
                style={{ fontSize: 9, fill: '#86868B', fontWeight: 'bold' }} 
              />
              <Tooltip 
                contentStyle={{ 
                  borderRadius: 16, 
                  backgroundColor: darkMode ? '#2C2C2E' : '#FFF', 
                  borderColor: darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                  fontSize: 11, 
                  fontWeight: 'bold',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
                }} 
                itemStyle={{ color: '#0071E3' }}
                cursor={{ stroke: '#0071E3', strokeWidth: 1, strokeDasharray: '3 3' }}
              />
              <Area 
                type="monotone" 
                dataKey="gpa" 
                stroke="#0071E3" 
                strokeWidth={3} 
                fillOpacity={1} 
                fill="url(#colorGpaProgression)" 
                name="Sessional GPA" 
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-[#86868B] gap-2 py-8">
            <TrendingUp size={32} className="opacity-20" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#86868B]/60">
              No historical GPA results compiled.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
