import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import api from '../services/api';

const getAuthConfig = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  },
});

const AISuggestionsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [guide, setGuide] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [selectedStepId, setSelectedStepId] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadedGuideId, setLoadedGuideId] = useState('');
  const [generating, setGenerating] = useState(false);
  const [reviewingId, setReviewingId] = useState('');
  const [error, setError] = useState('');
  const [conflictError, setConflictError] = useState('');
  const [notice, setNotice] = useState('');
  const isMountedRef = useRef(false);

  const requestPageData = useCallback(async () => {
    const [guidesResponse, suggestionsResponse] = await Promise.all([
      api.get('/guides/my-guides', getAuthConfig()),
      api.get(`/guides/${id}/suggestions`, getAuthConfig()),
    ]);
    const currentGuide = guidesResponse.data.guides.find(
      (item) => item._id === id,
    );

    return {
      guide: currentGuide || null,
      suggestions: currentGuide ? suggestionsResponse.data.suggestions : [],
      error: currentGuide
        ? ''
        : 'Guide not found or you do not have permission to view it.',
    };
  }, [id]);

  const applyPageData = useCallback(
    ({
      guide: currentGuide,
      suggestions: guideSuggestions,
      error: dataError,
    }) => {
      setGuide(currentGuide);
      setSuggestions(guideSuggestions);
      setError(dataError);
      setConflictError('');

      if (currentGuide) {
        setSelectedStepId((currentStepId) => (
          currentGuide.steps.some((step) => step._id === currentStepId)
            ? currentStepId
            : currentGuide.steps[0]?._id || ''
        ));
      }
    },
    [],
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    const loadInitialData = async () => {
      try {
        const pageData = await requestPageData();
        if (isActive) {
          applyPageData(pageData);
        }
      } catch (fetchError) {
        if (isActive) {
          setError(
            fetchError.response?.data?.message ||
            'Unable to load guide suggestions.',
          );
        }
      } finally {
        if (isActive) {
          setLoadedGuideId(id);
          setLoading(false);
        }
      }
    };

    loadInitialData();

    return () => {
      isActive = false;
    };
  }, [applyPageData, id, requestPageData]);

  const fetchPageData = async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }

    try {
      const pageData = await requestPageData();
      if (!isMountedRef.current) {
        return;
      }
      applyPageData(pageData);
    } catch (fetchError) {
      if (isMountedRef.current) {
        setError(
          fetchError.response?.data?.message ||
          'Unable to load guide suggestions.',
        );
      }
    } finally {
      if (isMountedRef.current) {
        setLoadedGuideId(id);
        if (showLoading) {
          setLoading(false);
        }
      }
    }
  };

  const handleGenerateSuggestion = async () => {
    if (!selectedStepId || generating) {
      return;
    }

    setGenerating(true);
    setError('');
    setConflictError('');
    setNotice('');

    try {
      const response = await api.post(
        `/guides/${id}/suggest`,
        { stepId: selectedStepId },
        getAuthConfig(),
      );

      if (!isMountedRef.current) {
        return;
      }
      setNotice(response.data.message || 'AI suggestion generated.');
      await fetchPageData(false);
    } catch (generateError) {
      if (isMountedRef.current) {
        setError(
          generateError.response?.data?.message ||
          'Unable to generate an AI suggestion.',
        );
      }
    } finally {
      if (isMountedRef.current) {
        setGenerating(false);
      }
    }
  };

  const handleReviewSuggestion = async (suggestionId, status) => {
    if (reviewingId) {
      return;
    }

    setReviewingId(suggestionId);
    setError('');
    setConflictError('');
    setNotice('');

    try {
      const response = await api.patch(
        `/guides/suggestion/${suggestionId}`,
        { status },
        getAuthConfig(),
      );

      if (!isMountedRef.current) {
        return;
      }
      setNotice(response.data.message || 'Suggestion reviewed successfully.');
      await fetchPageData(false);
    } catch (reviewError) {
      if (!isMountedRef.current) {
        return;
      }
      const message =
        reviewError.response?.data?.message ||
        'Unable to review this suggestion.';

      if (reviewError.response?.status === 409) {
        setConflictError(message);
      } else {
        setError(message);
      }
    } finally {
      if (isMountedRef.current) {
        setReviewingId('');
      }
    }
  };

  if (loading || loadedGuideId !== id) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <p className="text-slate-300">Loading AI suggestions...</p>
      </div>
    );
  }

  if (!guide) {
    return (
      <div className="min-h-screen bg-slate-900 px-6 py-10 text-white">
        <button
          onClick={() => navigate('/my-guides')}
          className="mb-6 flex items-center gap-2 text-blue-400 hover:text-blue-300"
        >
          <ArrowLeft size={18} />
          Back to My Guides
        </button>

        <p className="text-red-400">
          {error || 'Guide not found.'}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <button
          onClick={() => navigate('/my-guides')}
          className="mb-6 flex items-center gap-2 text-blue-400 hover:text-blue-300"
        >
          <ArrowLeft size={18} />
          Back to My Guides
        </button>

        <div className="mb-8">
          <div className="mb-2 flex items-center gap-3">
            <Sparkles className="text-blue-400" size={28} />
            <h1 className="text-3xl font-bold">AI Suggestions</h1>
          </div>

          <p className="text-slate-400">
            Generate and review AI-powered improvements for {guide.title}.
          </p>
        </div>

        {notice && (
          <div className="mb-5 rounded-lg border border-green-700 bg-green-900/30 p-4 text-green-300">
            {notice}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-lg border border-red-700 bg-red-900/30 p-4 text-red-300">
            {error}
          </div>
        )}

        {conflictError && (
          <div className="mb-5 rounded-lg border border-amber-700 bg-amber-900/30 p-4 text-amber-300">
            {conflictError}
          </div>
        )}

        <section className="mb-8 rounded-xl border border-slate-700 bg-slate-800 p-6">
          <h2 className="mb-4 text-xl font-semibold">
            Generate a suggestion
          </h2>

          <label
            htmlFor="step"
            className="mb-2 block text-sm text-slate-300"
          >
            Select a guide step
          </label>

          <select
            id="step"
            value={selectedStepId}
            onChange={(event) => setSelectedStepId(event.target.value)}
            className="mb-4 w-full rounded-lg border border-slate-600 bg-slate-700 px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
          >
            {guide.steps.map((step) => (
              <option key={step._id} value={step._id}>
                {step.title}
              </option>
            ))}
          </select>

          <button
            onClick={handleGenerateSuggestion}
            disabled={!selectedStepId || generating}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {generating ? (
              <RefreshCw size={18} className="animate-spin" />
            ) : (
              <Sparkles size={18} />
            )}
            {generating ? 'Generating...' : 'Generate Suggestion'}
          </button>
        </section>

        <section>
          <h2 className="mb-4 text-xl font-semibold">
            Generated Suggestions ({suggestions.length})
          </h2>

          {suggestions.length === 0 ? (
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-8 text-center">
              <Sparkles className="mx-auto mb-3 text-slate-500" size={32} />
              <p className="text-slate-400">
                No suggestions available yet. Generate one to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {suggestions.map((suggestion) => {
                const step = guide.steps.find(
                  (item) => item._id === suggestion.stepId,
                );

                return (
                  <article
                    key={suggestion._id}
                    className="rounded-xl border border-slate-700 bg-slate-800 p-6"
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold">
                          {step?.title || 'Guide step'}
                        </h3>
                        <p className="mt-1 text-sm text-slate-400">
                          Base version: {suggestion.baseVersion}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          suggestion.status === 'approved'
                            ? 'bg-green-900/50 text-green-300'
                            : suggestion.status === 'rejected'
                              ? 'bg-red-900/50 text-red-300'
                              : 'bg-amber-900/50 text-amber-300'
                        }`}
                      >
                        {suggestion.status}
                      </span>
                    </div>

                    <div className="mb-4">
                      <h4 className="mb-2 text-sm font-semibold text-slate-300">
                        AI Reason
                      </h4>
                      <p className="whitespace-pre-wrap text-sm leading-6 text-slate-400">
                        {suggestion.reason}
                      </p>
                    </div>

                    <div className="mb-5">
                      <h4 className="mb-2 text-sm font-semibold text-slate-300">
                        Suggested Content
                      </h4>
                      <div className="whitespace-pre-wrap rounded-lg border border-slate-700 bg-slate-900 p-4 text-sm leading-7 text-slate-200">
                        {suggestion.newBody}
                      </div>
                    </div>

                    {suggestion.status === 'pending' && (
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => handleReviewSuggestion(
                            suggestion._id,
                            'approved',
                          )}
                          disabled={Boolean(reviewingId)}
                          className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium hover:bg-green-500 disabled:opacity-50"
                        >
                          <Check size={16} />
                          {reviewingId === suggestion._id
                            ? 'Reviewing...'
                            : 'Approve'}
                        </button>

                        <button
                          onClick={() => handleReviewSuggestion(
                            suggestion._id,
                            'rejected',
                          )}
                          disabled={Boolean(reviewingId)}
                          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium hover:bg-red-500 disabled:opacity-50"
                        >
                          <X size={16} />
                          Reject
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default AISuggestionsPage;
