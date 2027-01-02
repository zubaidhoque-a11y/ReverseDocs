import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';

const EditGuidePage = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [title, setTitle] = useState('');
  const [steps, setSteps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchGuide = async () => {
      setLoading(true);
      setError('');
      setTitle('');
      setSteps([]);

      try {
        const response = await api.get('/guides/my-guides', {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        });
        const guide = response.data.guides.find((item) => item._id === id);

        if (!guide) {
          setError('Guide not found in your guides.');
          return;
        }

        setTitle(guide.title);
        setSteps([...guide.steps]
          .sort((first, second) => first.order - second.order)
          .map((step, index) => ({ ...step, order: index + 1 })));
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Failed to load guide.');
      } finally {
        setLoading(false);
      }
    };

    fetchGuide();
  }, [id]);

  const handleAddStep = () => {
    setSteps((currentSteps) => [
      ...currentSteps,
      { title: '', body: '', order: currentSteps.length + 1 },
    ]);
  };

  const handleRemoveStep = (index) => {
    setSteps((currentSteps) => {
      if (currentSteps.length <= 1) return currentSteps;
      return currentSteps
        .filter((_, stepIndex) => stepIndex !== index)
        .map((step, stepIndex) => ({ ...step, order: stepIndex + 1 }));
    });
  };

  const handleStepChange = (index, field, value) => {
    setSteps((currentSteps) => currentSteps.map((step, stepIndex) => (
      stepIndex === index ? { ...step, [field]: value } : step
    )));
  };

  const handleUpdateGuide = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!title.trim()) {
      setError('Please enter a guide title.');
      return;
    }
    if (steps.length === 0 || steps.some((step) => !step.title.trim() || !step.body.trim())) {
      setError('Please fill in the title and instructions for every step.');
      return;
    }

    setSaving(true);
    try {
      await api.put(
        `/guides/${id}`,
        {
          title,
          steps: steps.map((step, index) => ({
            ...(step._id ? { _id: step._id } : {}),
            title: step.title,
            body: step.body,
            order: index + 1,
          })),
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );
      setSuccess('Guide updated successfully. Returning to My Guides...');
      window.setTimeout(() => navigate('/my-guides'), 800);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Failed to update guide.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
        <p className="text-slate-400">Loading guide...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <button
            type="button"
            onClick={() => navigate('/my-guides')}
            className="flex items-center gap-2 text-slate-400 hover:text-white"
          >
            <ArrowLeft size={18} />
            Back to My Guides
          </button>
          <BookOpen size={28} className="text-blue-500" />
        </div>

        <h1 className="text-3xl font-bold mb-2">Edit Guide</h1>
        <p className="text-slate-400 mb-8">Update your guide and its steps.</p>

        {error && (
          <p role="alert" className="text-red-400 text-sm mb-4">{error}</p>
        )}

        {!error || steps.length > 0 ? (
          <form onSubmit={handleUpdateGuide}>
            <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
              <label htmlFor="guide-title" className="block text-sm font-medium mb-2">
                Guide Title
              </label>
              <input
                id="guide-title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500"
              />
            </div>

            {steps.map((step, index) => (
              <div
                key={step._id || `new-step-${index}`}
                className="bg-slate-800 p-6 rounded-xl border border-slate-700 mt-6"
              >
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-xl font-semibold">Step {index + 1}</h2>
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveStep(index)}
                      className="flex items-center gap-2 text-red-400 hover:text-red-300 transition"
                    >
                      <Trash2 size={18} />
                      Remove Step
                    </button>
                  )}
                </div>

                <div className="mb-5">
                  <label htmlFor={`step-title-${index}`} className="block text-sm font-medium mb-2">
                    Step Title
                  </label>
                  <input
                    id={`step-title-${index}`}
                    type="text"
                    value={step.title}
                    onChange={(event) => handleStepChange(index, 'title', event.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label htmlFor={`step-body-${index}`} className="block text-sm font-medium mb-2">
                    Step Instructions
                  </label>
                  <textarea
                    id={`step-body-${index}`}
                    rows="5"
                    value={step.body}
                    onChange={(event) => handleStepChange(index, 'body', event.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={handleAddStep}
              className="mt-6 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 px-5 py-3 rounded-lg font-medium transition"
            >
              <Plus size={18} />
              Add Another Step
            </button>

            {success && (
              <p role="status" className="text-green-400 text-sm mt-4">{success}</p>
            )}

            <div className="mt-8 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-8 py-3 rounded-lg font-semibold transition"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
};

export default EditGuidePage;
