import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BookOpen, ArrowLeft } from 'lucide-react';
import api from '../services/api';

const GuideReaderPage = () => {
    const { slug } = useParams();
    const navigate = useNavigate();

    const [guide, setGuide] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [stepStatus, setStepStatus] = useState({});
    const [session, setSession] = useState(null);
    const [sessionToken, setSessionToken] = useState('');
    const [sessionCompleted, setSessionCompleted] = useState(false);
    const [feedbackStepId, setFeedbackStepId] = useState(null);
    const [feedbackText, setFeedbackText] = useState('');
    const [feedbackError, setFeedbackError] = useState('');
    const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
    const [feedbackSubmittedByStep, setFeedbackSubmittedByStep] = useState({});
    const guideLoadRef = useRef(null);
    const viewedEventsRef = useRef(new Set());
    const stepStatusRef = useRef({});
    const completionRequestRef = useRef(false);
    const feedbackSubmittingRef = useRef(false);

    // Fetch guide and create reader session
    useEffect(() => {
        if (
            !guideLoadRef.current ||
            guideLoadRef.current.slug !== slug
        ) {
            stepStatusRef.current = {};
            completionRequestRef.current = false;
            feedbackSubmittingRef.current = false;
            setFeedbackStepId(null);
            setFeedbackText('');
            setFeedbackError('');
            setFeedbackSubmitting(false);
            setFeedbackSubmittedByStep({});
            setStepStatus({});
            setSessionCompleted(false);

            guideLoadRef.current = {
                slug,
                promise: (async () => {
                    const response = await api.get(`/guides/${slug}`);
                    const fetchedGuide = response.data.guide;

                    const sessionResponse = await api.post('/sessions/', {
                        guideId: fetchedGuide._id,
                    });

                    return {
                        guide: fetchedGuide,
                        session: sessionResponse.data.session,
                        sessionToken: sessionResponse.data.sessionToken,
                    };
                })(),
            };
        }

        const loadGuide = async () => {
            try {
                setLoading(true);
                setError('');

                const readerData = await guideLoadRef.current.promise;
                const { guide: fetchedGuide, session: readerSession, sessionToken: readerSessionToken } =
                    readerData;

                setGuide(fetchedGuide);
                setSession(readerSession);
                setSessionToken(readerSessionToken);

                await Promise.all(
                    fetchedGuide.steps.map(async (step) => {
                        const eventKey = `${readerSession._id}:${step._id}`;

                        if (viewedEventsRef.current.has(eventKey)) {
                            return;
                        }

                        viewedEventsRef.current.add(eventKey);

                        try {
                            await api.post(
                                '/events/',
                                {
                                    sessionId: readerSession._id,
                                    stepId: step._id,
                                    type: 'viewed',
                                },
                                {
                                    headers: {
                                        'x-session-token': readerSessionToken,
                                    },
                                }
                            );
                        } catch (eventError) {
                            viewedEventsRef.current.delete(eventKey);
                            console.error(
                                `Error recording viewed event for step ${step._id}:`,
                                eventError
                            );
                        }
                    })
                );
            } catch (loadError) {
                console.error('Error fetching guide or creating session:', loadError);

                setError(
                    loadError.response?.data?.message ||
                    'Failed to load guide. Please try again later.'
                );
            } finally {
                setLoading(false);
            }
        };

        loadGuide();
    }, [slug]);

    // Save step progress in the backend
    const handleStepStatus = async (stepId, type) => {
        if (!session || !sessionToken) {
            setError('Reader session is not ready. Please try again.');
            return;
        }

        try {
            await api.post(
                '/events/',
                {
                    sessionId: session._id,
                    stepId,
                    type,
                },
                {
                    headers: {
                        'x-session-token': sessionToken,
                    },
                }
            );

            const nextStatus = {
                ...stepStatusRef.current,
                [stepId]: type,
            };
            stepStatusRef.current = nextStatus;
            setStepStatus(nextStatus);

            setError('');

            if (
                type === 'done' &&
                guide?.steps.length > 0 &&
                guide.steps.every((step) => nextStatus[step._id] === 'done') &&
                !completionRequestRef.current
            ) {
                completionRequestRef.current = true;

                try {
                    await api.patch(
                        `/sessions/${session._id}/complete`,
                        {},
                        {
                            headers: {
                                'x-session-token': sessionToken,
                            },
                        }
                    );
                    setSessionCompleted(true);
                } catch (completionError) {
                    completionRequestRef.current = false;
                    console.error('Error completing reader session:', completionError);
                    setError(
                        completionError.response?.data?.message ||
                        'All steps are done, but the reader session could not be completed.'
                    );
                }
            }

        } catch (error) {
            console.error(`Error saving ${type} status:`, error);

            setError(
                error.response?.data?.message ||
                'Could not save your progress. Please try again.'
            );
        }
    };

    const handleMarkDone = (stepId) => {
        handleStepStatus(stepId, 'done');
    };

    const handleMarkStuck = (stepId) => {
        setFeedbackStepId(stepId);
        setFeedbackText('');
        setFeedbackError('');
        setFeedbackSubmittedByStep((previous) => ({
            ...previous,
            [stepId]: false,
        }));
    };

    const handleSubmitFeedback = async (stepId) => {
        const explanation = feedbackText.trim();

        if (!explanation || explanation.length > 2000) {
            setFeedbackError('Please enter feedback of 1 to 2,000 characters.');
            return;
        }

        if (!session || !sessionToken) {
            setFeedbackError('Reader session is not ready. Please try again.');
            return;
        }

        if (feedbackSubmittingRef.current) {
            return;
        }

        feedbackSubmittingRef.current = true;
        setFeedbackSubmitting(true);
        setFeedbackError('');

        try {
            await api.post(
                '/events/',
                {
                    sessionId: session._id,
                    stepId,
                    type: 'stuck',
                    errorText: explanation,
                },
                {
                    headers: {
                        'x-session-token': sessionToken,
                    },
                }
            );

            const nextStatus = {
                ...stepStatusRef.current,
                [stepId]: 'stuck',
            };
            stepStatusRef.current = nextStatus;
            setStepStatus(nextStatus);
            setFeedbackSubmittedByStep((previous) => ({
                ...previous,
                [stepId]: true,
            }));
            setFeedbackStepId(null);
            setFeedbackText('');
            setError('');
        } catch (feedbackRequestError) {
            console.error('Error submitting reader feedback:', feedbackRequestError);
            setFeedbackError(
                feedbackRequestError.response?.data?.message ||
                'Could not submit your feedback. Please try again.'
            );
        } finally {
            feedbackSubmittingRef.current = false;
            setFeedbackSubmitting(false);
        }
    };

    // Loading screen
    if (loading) {
        return (
            <div className="min-h-screen bg-slate-900 flex items-center justify-center">
                <p className="text-white text-lg">
                    Loading guide...
                </p>
            </div>
        );
    }

    // Error screen
    if (error && !guide) {
        return (
            <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center gap-4">
                <p className="text-red-400">
                    {error}
                </p>

                <button
                    onClick={() => navigate(-1)}
                    className="text-blue-400 hover:text-blue-300"
                >
                    Go Back
                </button>
            </div>
        );
    }

    if (!guide) {
        return null;
    }

    return (
        <div className="min-h-screen bg-slate-900 text-white px-6 py-10">
            <div className="max-w-4xl mx-auto">

                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-slate-400 hover:text-white mb-8"
                >
                    <ArrowLeft size={18} />
                    Go Back
                </button>

                <div className="mb-10">
                    <div className="flex items-center gap-2 text-blue-400 mb-3">
                        <BookOpen size={22} />
                        <span>ReverseDocs Guide</span>
                    </div>

                    <h1 className="text-3xl font-bold mb-3">
                        {guide.title}
                    </h1>

                    <p className="text-slate-400">
                        Version {guide.version} · {guide.steps.length} Steps
                    </p>
                </div>

                {error && (
                    <p className="text-red-400 mb-6">
                        {error}
                    </p>
                )}

                {sessionCompleted && (
                    <p className="mb-6 rounded-lg border border-green-700 bg-green-900/30 px-4 py-3 text-green-300">
                        Guide completed. Your reader session is complete.
                    </p>
                )}

                <div className="space-y-6">
                    {guide.steps.map((step, index) => (
                        <div
                            key={step._id || index}
                            className="bg-slate-800 border border-slate-700 rounded-xl p-6"
                        >
                            <p className="text-blue-400 text-sm mb-2">
                                Step {step.order}
                            </p>

                            <h2 className="text-xl font-semibold mb-3">
                                {step.title}
                            </h2>

                            <p className="text-slate-300 whitespace-pre-wrap leading-7">
                                {step.body}
                            </p>

                            <div className="flex gap-3 mt-6">
                                <button
                                    onClick={() => handleMarkDone(step._id)}
                                    disabled={!session}
                                    className={`px-4 py-2 rounded-lg disabled:opacity-50 ${
                                        stepStatus[step._id] === 'done'
                                            ? 'bg-green-600 text-white'
                                            : 'bg-slate-700 text-slate-300 hover:bg-green-600'
                                    }`}
                                >
                                    Done
                                </button>

                                <button
                                    onClick={() => handleMarkStuck(step._id)}
                                    disabled={!session}
                                    className={`px-4 py-2 rounded-lg disabled:opacity-50 ${
                                        stepStatus[step._id] === 'stuck'
                                            ? 'bg-red-600 text-white'
                                            : 'bg-slate-700 text-slate-300 hover:bg-red-600'
                                    }`}
                                >
                                    Stuck
                                </button>
                            </div>

                            {feedbackStepId === step._id && (
                                <form
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        handleSubmitFeedback(step._id);
                                    }}
                                    className="mt-5 rounded-lg border border-slate-700 bg-slate-900 p-4"
                                >
                                    <label
                                        htmlFor={`feedback-${step._id}`}
                                        className="mb-2 block text-sm font-medium text-slate-200"
                                    >
                                        What went wrong?
                                    </label>
                                    <textarea
                                        id={`feedback-${step._id}`}
                                        value={feedbackText}
                                        onChange={(event) => {
                                            setFeedbackText(event.target.value);
                                            setFeedbackError('');
                                        }}
                                        maxLength={2000}
                                        rows={3}
                                        placeholder="Describe what went wrong or where you got stuck..."
                                        className="w-full resize-y rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                                        required
                                    />
                                    <div className="mt-1 flex justify-end text-xs text-slate-500">
                                        {feedbackText.length}/2000
                                    </div>
                                    {feedbackError && (
                                        <p className="mt-2 text-sm text-red-400" role="alert">
                                            {feedbackError}
                                        </p>
                                    )}
                                    <div className="mt-4 flex flex-wrap gap-3">
                                        <button
                                            type="submit"
                                            disabled={
                                                feedbackSubmitting ||
                                                !feedbackText.trim() ||
                                                feedbackText.length > 2000
                                            }
                                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {feedbackSubmitting ? 'Submitting...' : 'Submit Feedback'}
                                        </button>
                                        <button
                                            type="button"
                                            disabled={feedbackSubmitting}
                                            onClick={() => {
                                                setFeedbackStepId(null);
                                                setFeedbackText('');
                                                setFeedbackError('');
                                            }}
                                            className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            )}

                            {feedbackSubmittedByStep[step._id] && (
                                <p className="mt-4 text-sm text-emerald-400" role="status">
                                    Feedback submitted. Thank you for letting us know.
                                </p>
                            )}
                        </div>
                    ))}
                </div>

            </div>
        </div>
    );
};

export default GuideReaderPage;
