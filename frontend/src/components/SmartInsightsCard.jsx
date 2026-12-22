import { Sparkles, TrendingUp, AlertTriangle, AlertCircle, Info } from 'lucide-react';

const SEVERITY_CONFIG = {
  success: {
    Icon: TrendingUp,
    bg: 'bg-emerald-50/70 border-emerald-200/80 dark:bg-emerald-500/10 dark:border-emerald-500/20',
    iconCls: 'text-emerald-600 dark:text-emerald-400',
    badgeCls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  warning: {
    Icon: AlertTriangle,
    bg: 'bg-amber-50/70 border-amber-200/80 dark:bg-amber-500/10 dark:border-amber-500/20',
    iconCls: 'text-amber-600 dark:text-amber-400',
    badgeCls: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  danger: {
    Icon: AlertCircle,
    bg: 'bg-rose-50/70 border-rose-200/80 dark:bg-rose-500/10 dark:border-rose-500/20',
    iconCls: 'text-rose-600 dark:text-rose-400',
    badgeCls: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  },
  info: {
    Icon: Info,
    bg: 'bg-slate-50 border-slate-200/80 dark:bg-slate-800/50 dark:border-slate-700/70',
    iconCls: 'text-indigo-600 dark:text-indigo-400',
    badgeCls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
};

export const SmartInsightsCard = ({ insights = [] }) => {
  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Smart Financial Insights
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Real-time analysis from your transaction & budget history
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {insights.map((insight) => {
          const cfg = SEVERITY_CONFIG[insight.severity] || SEVERITY_CONFIG.info;
          const Icon = cfg.Icon;
          return (
            <div
              key={insight.id}
              className={`rounded-xl border p-3.5 transition-colors ${cfg.bg}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${cfg.iconCls}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {insight.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                      {insight.message}
                    </p>
                  </div>
                </div>
                {insight.metric && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${cfg.badgeCls}`}
                  >
                    {insight.metric}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
