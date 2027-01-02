import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  LayoutDashboard,
  FileText,
  Plus,
  LogOut,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '../services/api';

const DashboardPage = () => {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem('user') || 'null');

  const [guides, setGuides] = useState([]);
  const [pendingSuggestions, setPendingSuggestions] = useState(0);
  const [loading, setLoading] = useState(true);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await api.get('/guides/my-guides', {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        });

        const userGuides = response.data.guides || [];
        setGuides(userGuides);

        const suggestionResponses = await Promise.allSettled(
          userGuides.map((guide) =>
            api.get(`/guides/${guide._id}/suggestions`, {
              headers: {
                Authorization: `Bearer ${localStorage.getItem('token')}`,
              },
            }),
          ),
        );

        const pendingCount = suggestionResponses.reduce(
          (total, result) => {
            if (result.status !== 'fulfilled') {
              return total;
            }

            const suggestions = result.value.data.suggestions || [];

            return total + suggestions.filter(
              (suggestion) => suggestion.status === 'pending',
            ).length;
          },
          0,
        );

        setPendingSuggestions(pendingCount);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 text-white flex">

      {/* Sidebar */}
      <aside className="w-64 bg-slate-800 border-r border-slate-700 min-h-screen p-6 flex flex-col">

        {/* Logo */}
        <div className="flex items-center gap-3 mb-10">
          <div className="bg-blue-600 p-2 rounded-lg">
            <BookOpen size={24} />
          </div>

          <h1 className="text-xl font-bold">
            ReverseDocs
          </h1>
        </div>

        {/* Navigation */}
        <nav className="space-y-3">

          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-3 w-full bg-blue-600 px-4 py-3 rounded-lg text-left"
          >
            <LayoutDashboard size={20} />
            Dashboard
          </button>

          <button
            onClick={() => navigate('/my-guides')}
            className="flex items-center gap-3 w-full text-slate-400 hover:bg-slate-700 hover:text-white px-4 py-3 rounded-lg transition"
          >
            <FileText size={20} />
            My Guides
          </button>

          <button
            onClick={() => navigate('/create-guide')}
            className="flex items-center gap-3 w-full text-slate-400 hover:bg-slate-700 hover:text-white px-4 py-3 rounded-lg transition"
          >
            <Plus size={20} />
            Create Guide
          </button>

        </nav>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full text-red-400 hover:bg-slate-700 px-4 py-3 rounded-lg transition mt-auto"
        >
          <LogOut size={20} />
          Logout
        </button>

      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">

        <h2 className="text-2xl font-bold">
          Welcome back, {user?.username || 'User'}!
        </h2>

        <p className="text-slate-400 mt-2">
          Manage your documentation in one place.
        </p>

        {/* Dashboard Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">

          {/* Total Guides */}
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-xl">
            <h3 className="text-slate-400 text-sm">
              Total Guides
            </h3>

            <p className="text-3xl font-bold mt-3">
              {loading ? '...' : guides.length}
            </p>
          </div>

          {/* Total Readers */}
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-xl">
            <h3 className="text-slate-400 text-sm">
              Total Readers
            </h3>

            <p className="text-3xl font-bold mt-3">
              —
            </p>
          </div>

          {/* Pending Suggestions */}
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-xl">
            <h3 className="text-slate-400 text-sm">
              Pending Suggestions
            </h3>

            <p className="text-3xl font-bold mt-3">
              {loading ? '...' : pendingSuggestions}
            </p>
          </div>

        </div>

        {/* Create New Guide */}
        <div className="mt-10 bg-slate-800 border border-slate-700 rounded-xl p-6">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

            <div>
              <h3 className="text-xl font-bold">
                Create a New Guide
              </h3>

              <p className="text-slate-400 mt-2">
                Start writing helpful documentation for your readers.
              </p>
            </div>

            <button
              onClick={() => navigate('/create-guide')}
              className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 px-5 py-3 rounded-lg font-semibold transition"
            >
              <Plus size={15} />
              Create Guide
            </button>

          </div>

        </div>

        {/* My Recent Guides */}
        <div className="mt-10">

          <div className="flex items-center justify-between mb-5">
            <h3 className="text-xl font-bold">
              My Recent Guides
            </h3>

            <button
              onClick={() => navigate('/my-guides')}
              className="text-blue-400 hover:text-blue-300 text-sm font-medium"
            >
              View All
            </button>
          </div>

          {/* Guides List */}
          {loading ? (
            <p className="text-slate-400 text-center py-10">
              Loading your guides...
            </p>
          ) : guides.length === 0 ? (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-10 text-center">

              <FileText
                size={40}
                className="text-slate-500 mx-auto mb-4"
              />

              <h4 className="text-lg font-semibold">
                No guides created yet
              </h4>

              <p className="text-slate-400 mt-2">
                Your recently created guides will appear here.
              </p>

              <button
                onClick={() => navigate('/create-guide')}
                className="mt-5 bg-blue-600 hover:bg-blue-500 px-5 py-2.5 rounded-lg font-medium transition"
              >
                Create Your First Guide
              </button>

            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              {guides.slice(0, 4).map((guide) => (
                <div
                  key={guide._id}
                  className="bg-slate-800 border border-slate-700 rounded-xl p-6"
                >

                  <h4 className="text-lg font-semibold">
                    {guide.title}
                  </h4>

                  <p className="text-slate-400 text-sm mt-2">
                    Version {guide.version}
                  </p>

                  <p className="text-slate-500 text-sm mt-1">
                    {guide.steps.length} steps
                  </p>

                  <button
                    onClick={() => navigate(`/guide/${guide.slug}`)}
                    className="mt-5 text-blue-400 hover:text-blue-300 text-sm font-medium"
                  >
                    View Guide →
                  </button>

                </div>
              ))}

            </div>
          )}

        </div>

      </main>
    </div>
  );
};

export default DashboardPage;
