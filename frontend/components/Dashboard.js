import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  DollarSign,
  Users,
  Shield,
  AlertTriangle,
  TrendingUp,
  Activity,
} from 'lucide-react';

// Color palette
const COLORS = {
  primary: '#0ea5e9',
  purple: '#8b5cf6',
  pink: '#ec4899',
  teal: '#14b8a6',
  orange: '#f97316',
  green: '#22c55e',
  red: '#ef4444',
};

const BAR_COLORS = ['#0ea5e9', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

// Stat Card Component
function StatCard({ title, value, subtitle, icon: Icon, color, delay = 0 }) {
  return (
    <div
      className="glass-card p-6 stat-card opacity-0"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-400 text-sm font-medium mb-1">{title}</p>
          <p className={`text-3xl font-bold ${color}`}>{value}</p>
          {subtitle && (
            <p className="text-gray-500 text-xs mt-1">{subtitle}</p>
          )}
        </div>
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center ${color.replace('text-', 'bg-')}/10`}
        >
          <Icon className={`w-6 h-6 ${color}`} />
        </div>
      </div>
    </div>
  );
}

// Custom Tooltip for Bar Chart
function CustomBarTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card p-3 !bg-slate-800/95">
        <p className="text-white font-medium">{label}</p>
        <p className="text-primary-400">
          {payload[0].value.toLocaleString()} tokens
        </p>
      </div>
    );
  }
  return null;
}

// Custom Tooltip for Pie Chart
function CustomPieTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card p-3 !bg-slate-800/95">
        <p className="text-white font-medium">{payload[0].name}</p>
        <p style={{ color: payload[0].payload.fill }}>
          {payload[0].value} requests
        </p>
      </div>
    );
  }
  return null;
}

export default function Dashboard({ stats }) {
  if (!stats) return null;

  const {
    total_cost,
    usage_by_team,
    security_events,
    total_requests,
    blocked_requests,
  } = stats;

  // Calculate safe vs blocked for pie chart
  const safeRequests = total_requests - blocked_requests;
  const requestDistribution = [
    { name: 'Safe Requests', value: safeRequests, fill: COLORS.green },
    { name: 'Blocked Requests', value: blocked_requests, fill: COLORS.red },
  ];

  // Calculate total tokens
  const totalTokens = usage_by_team.reduce((sum, t) => sum + t.tokens, 0);

  // Format security events for display
  const formattedSecurityEvents = security_events.map((e, i) => ({
    ...e,
    type: e.type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    fill: BAR_COLORS[i % BAR_COLORS.length],
  }));

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Estimated Cost"
          value={`$${total_cost.toFixed(2)}`}
          subtitle="This billing period"
          icon={DollarSign}
          color="text-green-400"
          delay={0.1}
        />
        <StatCard
          title="Active Teams"
          value={usage_by_team.length}
          subtitle={`${totalTokens.toLocaleString()} total tokens`}
          icon={Users}
          color="text-primary-400"
          delay={0.2}
        />
        <StatCard
          title="Total Requests"
          value={total_requests.toLocaleString()}
          subtitle={`${((safeRequests / total_requests) * 100).toFixed(1)}% success rate`}
          icon={Activity}
          color="text-purple-400"
          delay={0.3}
        />
        <StatCard
          title="Blocked Threats"
          value={blocked_requests}
          subtitle={`${security_events.length} threat types detected`}
          icon={Shield}
          color="text-red-400"
          delay={0.4}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Token Usage by Team - Bar Chart */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-primary-400" />
            <h2 className="text-lg font-semibold text-white">
              Token Usage by Team
            </h2>
          </div>
          <div className="chart-container h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={usage_by_team}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.1)"
                  vertical={false}
                />
                <XAxis
                  dataKey="team"
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip content={<CustomBarTooltip />} />
                <Bar dataKey="tokens" radius={[8, 8, 0, 0]}>
                  {usage_by_team.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={BAR_COLORS[index % BAR_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Safe vs Blocked - Pie Chart */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-5 h-5 text-green-400" />
            <h2 className="text-lg font-semibold text-white">
              Safe vs Blocked Requests
            </h2>
          </div>
          <div className="chart-container h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={requestDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {requestDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<CustomPieTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value) => (
                    <span className="text-gray-300 text-sm">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Security Events */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-orange-400" />
          <h2 className="text-lg font-semibold text-white">
            Security Events by Type
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {formattedSecurityEvents.map((event, index) => (
            <div
              key={event.type}
              className="p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">{event.type}</p>
                  <p
                    className="text-2xl font-bold mt-1"
                    style={{ color: event.fill }}
                  >
                    {event.count}
                  </p>
                </div>
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: `${event.fill}20` }}
                >
                  <AlertTriangle
                    className="w-5 h-5"
                    style={{ color: event.fill }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
