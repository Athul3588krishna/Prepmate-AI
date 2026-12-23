import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Mic, MicOff, Send, Volume2 } from 'lucide-react';
import { sessionsAPI } from '../services/api.js';
import { useVoiceInteraction } from '../hooks/useVoiceInteraction.js';
import { ErrorBanner, LoadingSpinner } from '../components/StatusStates.jsx';

export default function PracticeSessionPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [slideNumber, setSlideNumber] = useState(1);
  const [pendingVoiceMetrics, setPendingVoiceMetrics] = useState(null);

  const bottomRef = useRef(null);
  const {
    isRecognitionSupported,
    isSynthesisSupported,
    listening,
    voiceError,
    startListening,
    stopListening,
    speakText,
  } = useVoiceInteraction();

  useEffect(() => {
    setLoading(true);
    sessionsAPI
      .get(id)
      .then((data) => {
        setSession(data);
        setSlideNumber(data.config?.currentSlide || 1);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session?.messages?.length]);

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!input.trim() || sending || session?.status !== 'active') return;

    setSending(true);
    setError('');
    try {
      const payload = {
        content: input.trim(),
        inputType: pendingVoiceMetrics ? 'voice' : 'text',
        ...(pendingVoiceMetrics ? { voiceMetrics: pendingVoiceMetrics } : {}),
        ...(session.mode === 'presentation' ? { slideNumber } : {}),
      };
      const res = await sessionsAPI.sendMessage(id, payload);
      setSession((prev) => ({
        ...prev,
        config: res.config || prev.config,
        messages: [...(prev.messages || []), res.userMessage, res.aiMessage],
      }));
      setInput('');
      setPendingVoiceMetrics(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleVoiceToggle = () => {
    if (listening) {
      stopListening();
      return;
    }
    startListening((transcript, metrics) => {
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setPendingVoiceMetrics(metrics);
    });
  };

  const handleEvaluate = async () => {
    setEvaluating(true);
    setError('');
    try {
      await sessionsAPI.evaluate(id);
      navigate(`/evaluations/${id}`);
    } catch (err) {
      setError(err.message);
      setEvaluating(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading practice session..." />;
  if (!session) return <ErrorBanner message={error || 'Session not found.'} />;

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] space-y-4">
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 uppercase">
              {session.mode.replace('_', ' ')}
            </span>
            <span className="text-xs text-slate-400 capitalize">{session.difficulty}</span>
          </div>
          <h2 className="text-lg font-bold text-white mt-1">{session.title}</h2>
        </div>

        <div className="flex items-center gap-3">
          {session.mode === 'presentation' && (
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs">
              <span className="text-slate-400">Slide</span>
              <input
                type="number"
                min={1}
                max={session.config?.totalSlides || 50}
                value={slideNumber}
                onChange={(e) => setSlideNumber(Number(e.target.value) || 1)}
                className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white text-center"
              />
              <span className="text-slate-500">/ {session.config?.totalSlides || 1}</span>
            </div>
          )}

          {session.status === 'active' ? (
            <button
              onClick={handleEvaluate}
              disabled={evaluating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {evaluating ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              {evaluating ? 'Evaluating...' : 'End & Evaluate'}
            </button>
          ) : (
            <button
              onClick={() => navigate(`/evaluations/${id}`)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold cursor-pointer"
            >
              View Evaluation Report
            </button>
          )}
        </div>
      </div>

      {(error || voiceError) && <ErrorBanner message={error || voiceError} />}

      <div className="flex-1 overflow-y-auto rounded-2xl bg-slate-900/60 border border-slate-800 p-4 space-y-4">
        {(session.messages || []).map((msg, idx) => {
          const isUser = msg.sender === 'user';
          return (
            <div key={msg._id || idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-100 border border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-4 mb-1">
                  <span className="text-xs font-semibold opacity-80">
                    {msg.speakerName || (isUser ? 'You' : 'PrepMate AI')}
                    {msg.inputType === 'voice' ? ' (Voice)' : ''}
                  </span>
                  {!isUser && isSynthesisSupported && (
                    <button
                      type="button"
                      onClick={() => speakText(msg.content)}
                      className="text-slate-300 hover:text-white cursor-pointer"
                      title="Listen to response"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          );
        })}
        {sending && (
          <div className="flex justify-start">
            <div className="rounded-2xl px-4 py-3 bg-slate-800 border border-slate-700 text-slate-400 text-sm flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              PrepMate AI is thinking...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {session.status === 'active' && (
        <form onSubmit={handleSend} className="flex items-end gap-2">
          {isRecognitionSupported && (
            <button
              type="button"
              onClick={handleVoiceToggle}
              className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                listening
                  ? 'bg-rose-600 border-rose-500 text-white animate-pulse'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
              }`}
              title={listening ? 'Stop recording' : 'Speak your answer'}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
          )}
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type your response (or click the mic to speak)..."
            className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none resize-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white cursor-pointer"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      )}
    </div>
  );
}
