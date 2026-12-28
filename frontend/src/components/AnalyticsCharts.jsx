import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Card from "./Card";

export function DistributionChart({ title, subtitle, data = [] }) {
  const palette = ["#00D9FF", "#635BFF", "#A855F7", "#00E5A8", "#FFB547", "#FF5470"];

  return (
    <Card className="p-6">
      <h3 className="text-base font-bold text-white">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-[#9CAAC2]">{subtitle}</p>}

      {data.length === 0 ? (
        <p className="py-12 text-center text-xs text-[#6E7E9B]">
          No data available yet.
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          {data.map((item, idx) => {
            const maxVal = Math.max(...data.map((d) => d.value), 1);
            const widthPct = Math.round((item.value / maxVal) * 100);
            const color = item.hex || palette[idx % palette.length];
            return (
              <div key={item.label}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#EAF0FF]">{item.label}</span>
                  <span className="font-mono font-bold text-[#00D9FF]">
                    {item.value}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#080D1B]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${item.color || ""}`}
                    style={{
                      width: `${item.value > 0 ? Math.max(widthPct, 4) : 0}%`,
                      backgroundColor: item.color ? undefined : color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export function TimelineChart({ title, subtitle, points = [] }) {
  return (
    <Card className="p-6">
      <h3 className="text-base font-bold text-white">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-[#9CAAC2]">{subtitle}</p>}

      {points.length === 0 ? (
        <p className="py-12 text-center text-xs text-[#6E7E9B]">
          No timeline activity recorded yet.
        </p>
      ) : (
        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={points}>
              <CartesianGrid stroke="rgba(156,170,194,0.1)" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="#9CAAC2" fontSize={11} />
              <YAxis stroke="#9CAAC2" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111A30",
                  border: "1px solid rgba(0,217,255,0.3)",
                  borderRadius: "12px",
                  color: "#EAF0FF",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                {points.map((p, idx) => (
                  <Cell
                    key={p.date}
                    fill={idx % 2 === 0 ? "#635BFF" : "#00D9FF"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
