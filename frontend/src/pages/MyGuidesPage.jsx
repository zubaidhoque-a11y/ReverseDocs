import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FileText, ArrowLeft, Pencil, BarChart3, Sparkles } from 'lucide-react';
import api from '../services/api';

const MyGuidesPage = () => {
  const navigate = useNavigate();

  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  const fetchGuides = async () => {
    try {
      const response = await api.get('/guides/my-guides', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      setGuides(response.data.guides);
    } catch (error) {
      console.error('Error fetching guides:', error);
    } finally {
      setLoading(false);
    }
  };
  fetchGuides();
  }, []);


  return (
  <div className="min-h-screen bg-slate-900 text-white p-8">

    {/* Header */}
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10">
      <div>
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-slate-400 hover:text-white mb-5 transition">
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>
        <h1 className="text-3xl font-bold">
          My Guides
        </h1>
        <p className="text-slate-400 mt-2">
          Manage all your documentation in one place.
        </p>
      </div>
      <button
        onClick={() => navigate('/create-guide')}
        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 px-5 py-3 rounded-lg font-semibold transition">
        <Plus size={18} />
        Create New Guide
      </button>
    </div>
    {/* Guides List */}
{loading ? (
  <p className="text-slate-400 text-center py-10">
    Loading your guides...
  </p>
) : guides.length === 0 ? (
  <div className="bg-slate-800 border border-slate-700 rounded-xl p-10 text-center">
    <FileText size={40} className="text-slate-500 mx-auto mb-4" />

    <h3 className="text-xl font-semibold">
      No guides created yet
    </h3>

    <p className="text-slate-400 mt-2">
      Start creating your first documentation guide.
    </p>

    <button
      onClick={() => navigate('/create-guide')}
      className="mt-5 bg-blue-600 hover:bg-blue-500 px-5 py-2.5 rounded-lg font-medium transition"
    >
      Create Your First Guide
    </button>
  </div>
) : (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {guides.map((guide) => (
      <div
        key={guide._id}
        className="bg-slate-800 border border-slate-700 rounded-xl p-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-blue-600/20 p-3 rounded-lg">
            <FileText size={24} className="text-blue-400" />
          </div>

          <span className="text-slate-400 text-sm">
            Version {guide.version}
          </span>
        </div>

        <h3 className="text-lg font-bold">
          {guide.title}
        </h3>

        <p className="text-slate-400 text-sm mt-3">
          {guide.steps.length} steps
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-5">
          <button
            onClick={() => navigate(`/guide/${guide.slug}`)}
            className="text-blue-400 hover:text-blue-300 text-sm font-semibold"
          >
            View Guide →
          </button>
          <button
            onClick={() => navigate(`/edit-guide/${guide._id}`)}
            className="flex items-center gap-2 text-slate-300 hover:text-white text-sm font-semibold"
          >
            <Pencil size={15} />
            Edit
          </button>
          <button
            onClick={() => navigate(`/analytics/${guide._id}`, {
              state: { guideTitle: guide.title },
            })}
            className="flex items-center gap-2 text-slate-300 hover:text-white text-sm font-semibold"
          >
            <BarChart3 size={15} />
            Analytics
          </button>
          <button
            onClick={() => navigate(`/ai-suggestions/${guide._id}`)}
            className="flex items-center gap-2 text-slate-300 hover:text-white text-sm font-semibold"
          >
            <Sparkles size={15} />
            AI Suggestions
          </button>
        </div>
      </div>
    ))}
     </div>
    )}
  </div>
  );
};

export default MyGuidesPage;