import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CircleCheck,
  Clock3,
  Percent,
  Timer,
  UserRound,
  Users,
} from 'lucide-react';
import api from '../services/api';

const AnalyticsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [analytics, setAnalytics] = useState(null);
  const [guideTitle, setGuideTitle] = useState(
    location.state?.guideTitle || '',
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnalytics = async () => {
      const token = localStorage.getItem('token');
      const headers = {
        Authorization: `Bearer ${token}`,
      };

      try {
        setLoading(true);
        setError('');

        const analyticsResponse = await api.get(
          `/analytics/${id}/stats`,
          { headers },
        );

        setAnalytics(analyticsResponse.data.analytics);

        if (!location.state?.guideTitle) {
          const guidesResponse = await api.get('/guides/my-guides', { headers });
          const guide = guidesResponse.data.guides.find(
            (item) => item._id === id,
          );

          if (guide) {
            setGuideTitle(guide.title);
          }
        }
      } catch (fetchError) {
        const message =
          fetchError.response?.data?.message ||
          'Unable to load analytics data.';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [id, location.state?.guideTitle]);

  const completionRate =
    analytics && analytics.totalSessions > 0
      ? (analytics.completedSessions / analytics.totalSessions) * 100
      : 0;

  const metricCards = analytics
    ? [
        {
          label: 'Total Sessions',
          value: analytics.totalSessions,
          icon: Users,
          iconClass: 'bg-blue-600/20 text-blue-400',
        },
        {
          label: 'Completed Sessions',
          value: analytics.completedSessions,
          icon: CircleCheck,
          iconClass: 'bg-emerald-600/20 text-emerald-400',
        },
        {
          label: 'Active Sessions',
          value: analytics.activeSessions,
          icon: Activity,
          iconClass: 'bg-cyan-600/20 text-cyan-400',
        },
        {
          label: 'Inactive Sessions',
          value: analytics.inactiveSessions,
          icon: UserRound,
          iconClass: 'bg-amber-600/20 text-amber-400',
        },
        {
          label: 'Inactive Rate',
          value: `${analytics.inactiveRate}%`,
          icon: Percent,
          iconClass: 'bg-orange-600/20 text-orange-400',
        },
        {
          label: 'Median Completion Time',
          value: `${analytics.medianCompletionTime} min`,
          icon: Timer,
          iconClass: 'bg-violet-600/20 text-violet-400',
        },
        {
          label: 'Completion Rate',
          value: `${completionRate.toFixed(2)}%`,
          icon: BarChart3,
          iconClass: 'bg-blue-600/20 text-blue-400',
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <button
          type="button"
          onClick={() => navigate('/my-guides')}
          className="mb-6 flex items-center gap-2 text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to My Guides
        </button>

        <header className="mb-8">
          <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
          <p className="mt-2 text-slate-400">
            {guideTitle ? `Performance for ${guideTitle}` : 'Guide performance'}
          </p>
        </header>

        {loading ? (
          <div className="rounded-xl border border-slate-700 bg-slate-800 p-10 text-center">
            <Clock3 size={38} className="mx-auto mb-4 text-slate-500" />
            <p className="text-slate-400">Loading analytics...</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-8 text-center">
            <Activity size={38} className="mx-auto mb-4 text-red-400" />
            <h2 className="text-lg font-semibold">Could not load analytics</h2>
            <p className="mt-2 text-slate-400">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 font-medium transition hover:bg-blue-500"
            >
              Try Again
            </button>
          </div>
        ) : analytics ? (
          <>
            {analytics.totalSessions === 0 ? (
              <div className="mb-8 rounded-xl border border-slate-700 bg-slate-800 p-10 text-center">
                <BarChart3 size={40} className="mx-auto mb-4 text-slate-500" />
                <h2 className="text-xl font-semibold">No analytics yet</h2>
                <p className="mt-2 text-slate-400">
                  Reader sessions and step activity will appear here once users
                  start using this guide.
                </p>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {metricCards.map((metric) => {
                const Icon = metric.icon;

                return (
                  <div
                    key={metric.label}
                    className="rounded-xl border border-slate-700 bg-slate-800 p-6"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm text-slate-400">{metric.label}</p>
                        <p className="mt-3 text-3xl font-bold">{metric.value}</p>
                      </div>
                      <div className={`rounded-lg p-3 ${metric.iconClass}`}>
                        <Icon size={20} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <section className="mt-8">
              <div className="mb-5">
                <h2 className="text-xl font-bold">Step Performance</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Reader interactions across each guide step.
                </p>
              </div>

              {analytics.stepStats.length === 0 ? (
                <div className="rounded-xl border border-slate-700 bg-slate-800 p-8 text-center">
                  <p className="text-slate-400">No step statistics available.</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-700">
                  <table className="w-full min-w-[900px] text-left">
                    <thead className="bg-slate-800 text-sm text-slate-400">
                      <tr>
                        <th className="px-5 py-4 font-medium">Step</th>
                        <th className="px-5 py-4 font-medium">Views</th>
                        <th className="px-5 py-4 font-medium">Completed</th>
                        <th className="px-5 py-4 font-medium">Stuck</th>
                        <th className="px-5 py-4 font-medium">
                          Interacted Sessions
                        </th>
                        <th className="px-5 py-4 font-medium">Stuck Rate</th>
                        <th className="px-5 py-4 font-medium">Step Drop-off</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700 bg-slate-900">
                      {[...analytics.stepStats]
                        .sort((a, b) => a.order - b.order)
                        .map((step) => (
                          <tr key={step.stepId} className="hover:bg-slate-800/60">
                            <td className="px-5 py-4">
                              <p className="font-semibold">
                                {step.order}. {step.title}
                              </p>
                            </td>
                            <td className="px-5 py-4 text-slate-300">
                              {step.views}
                            </td>
                            <td className="px-5 py-4 text-slate-300">
                              {step.completed}
                            </td>
                            <td className="px-5 py-4 text-slate-300">
                              {step.stuck}
                            </td>
                            <td className="px-5 py-4 text-slate-300">
                              {step.interactedSessions}
                            </td>
                            <td className="px-5 py-4 text-slate-300">
                              {step.stuckRate}%
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <span className="min-w-12 text-slate-300">
                                  {step.stepDropOff}
                                </span>
                                <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-700">
                                  <div
                                    className="h-full rounded-full bg-blue-500"
                                    style={{
                                      width: `${Math.min(
                                        100,
                                        Math.max(0, step.inactiveRate),
                                      )}%`,
                                    }}
                                  />
                                </div>
                                <span className="text-sm text-slate-400">
                                  {step.inactiveRate}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </div>
  );
};

export default AnalyticsPage;
