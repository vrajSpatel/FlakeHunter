import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

function RunTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { commit, flaky, failed, createdAt } = payload[0].payload;
  return (
    <div className="rounded border border-line bg-white px-3 py-2 text-sm">
      <p className="font-mono">{commit.slice(0, 7)}</p>
      <p>
        {flaky} flaky, {failed} failed
      </p>
      <p className="text-muted">{new Date(createdAt).toLocaleString()}</p>
    </div>
  );
}

export default function Trend({ runs }) {
  return (
    <div className="h-56 rounded border border-line bg-white py-4 pr-4">
      <ResponsiveContainer>
        <LineChart data={runs}>
          <CartesianGrid vertical={false} stroke="var(--color-line)" />
          <XAxis dataKey="id" tick={false} axisLine={{ stroke: 'var(--color-line)' }} tickLine={false} height={8} />
          <YAxis allowDecimals={false} width={40} axisLine={false} tickLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 13 }} />
          <Tooltip content={<RunTooltip />} />
          <Line dataKey="flaky" stroke="var(--color-accent)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
