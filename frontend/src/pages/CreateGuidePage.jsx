
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ArrowLeft, Plus, Trash2 } from 'lucide-react';
import api from '../services/api';

const CreateGuidePage = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  const [steps, setSteps] = useState([
    {
      title: '',
      body: '',
      order: 1,
    },
  ]);

  // Add a new step
  const handleAddStep = () => {
    setSteps([
      ...steps,
      {
        title: '',
        body: '',
        order: steps.length + 1,
      },
    ]);
  };

  // Remove a step
  const handleRemoveStep = (index) => {
    const updatedSteps = steps.filter(
      (_, i) => i !== index
    );

    const reorderedSteps = updatedSteps.map(
      (step, i) => ({
        ...step,
        order: i + 1,
      })
    );

    setSteps(reorderedSteps);
  };

  // Update a step field
  const handleStepChange = (index, field, value) => {
    const updatedSteps = [...steps];

    updatedSteps[index] = {
      ...updatedSteps[index],
      [field]: value,
    };

    setSteps(updatedSteps);
  };

  // Create guide
  const handleCreateGuide = async (e) => {
    e.preventDefault();

    setError('');

    if (!title.trim()) {
      setError('Please enter a guide title.');
      return;
    }

    if (steps.some((step) => !step.title.trim() || !step.body.trim())) {
      setError('Please fill in the title and instructions for every step.');
      return;
    }

    try {
      const response = await api.post(
        '/guides/',
        {
          title,
          steps,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      console.log('Guide created:', response.data);

      navigate('/my-guides');
    } catch (error) {
      setError(
        error.response?.data?.message || 'Failed to create guide.'
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white p-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-slate-400 hover:text-white"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>

          <BookOpen size={28} className="text-blue-500" />
        </div>

        <h1 className="text-3xl font-bold mb-2">
          Create New Guide
        </h1>

        <p className="text-slate-400 mb-8">
          Write a step-by-step guide for your readers.
        </p>

        <form onSubmit={handleCreateGuide}>

          {/* Guide Title */}
          <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">

            <label className="block text-sm font-medium mb-2">
              Guide Title
            </label>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. How to Set Up a MERN Project"
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500"
            />

          </div>

          {/* Guide Steps */}
          {steps.map((step, index) => (
            <div
              key={index}
              className="bg-slate-800 p-6 rounded-xl border border-slate-700 mt-6"
            >

              {/* Step Header */}
              <div className="flex items-center justify-between mb-5">

                <h2 className="text-xl font-semibold">
                  Step {step.order}
                </h2>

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

              {/* Step Title */}
              <div className="mb-5">

                <label className="block text-sm font-medium mb-2">
                  Step Title
                </label>

                <input
                  type="text"
                  placeholder="e.g. Install Node.js"
                  value={step.title}
                  onChange={(e) =>
                    handleStepChange(index, 'title', e.target.value)
                  }
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500"
                />

              </div>

              {/* Step Instructions */}
              <div>

                <label className="block text-sm font-medium mb-2">
                  Step Instructions
                </label>

                <textarea
                  rows="5"
                  placeholder="Explain this step..."
                  value={step.body}
                  onChange={(e) =>
                    handleStepChange(index, 'body', e.target.value)
                  }
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500"
                />

              </div>

            </div>
          ))}

          {/* Add Another Step */}
          <button
            type="button"
            onClick={handleAddStep}
            className="mt-6 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 px-5 py-3 rounded-lg font-medium transition">
            <Plus size={18} />
            Add Another Step
          </button>
          {/* Error Message */}
          {error && (
            <p className="text-red-400 text-sm mt-4">
              {error}
            </p>
          )}

          {/* Create Guide Button */}
          <div className="mt-8 flex justify-end">
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-lg font-semibold transition"
            >
              Create Guide
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default CreateGuidePage;
