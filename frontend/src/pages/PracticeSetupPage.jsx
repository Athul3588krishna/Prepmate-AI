import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, GraduationCap, MessageSquare, Presentation, Users, Play, Loader2 } from 'lucide-react';
import { resourcesAPI, sessionsAPI } from '../services/api.js';
import { ErrorBanner } from '../components/StatusStates.jsx';

const MODES = [
  {
    id: 'interview',
    label: 'AI Interview',
    desc: 'Technical & HR mock interviews tailored to your resume and target role.',
    icon: Briefcase,
  },
  {
    id: 'presentation',
    label: 'Presentation & Seminar',
    desc: 'Slide-by-slide practice with AI audience feedback and Q&A.',
    icon: Presentation,
  },
  {
    id: 'viva',
    label: 'AI Viva',
    desc: 'Conceptual and academic examiner simulation with adaptive follow-ups.',
    icon: GraduationCap,
  },
  {
    id: 'group_discussion',
    label: 'Group Discussion',
    desc: 'Multi-perspective AI panel debating real-world topics with you.',
    icon: Users,
  },
  {
    id: 'communication',
    label: 'Communication',
    desc: 'English fluency, grammar, vocabulary, and structured speaking.',
    icon: MessageSquare,
  },
];

export default function PracticeSetupPage() {
  const [mode, setMode] = useState('interview');
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [interactionMode, setInteractionMode] = useState('mixed');
  const [interviewType, setInterviewType] = useState('mixed');
  const [targetRole, setTargetRole] = useState('Full Stack Developer');
  const [selectedResources, setSelectedResources] = useState([]);
  const [resources, setResources] = useState([]);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    resourcesAPI.list().then(setResources).catch(() => {});
  }, []);

  const toggleResource = (id) => {
    setSelectedResources((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleStart = async (e) => {
    e.preventDefault();
    setStarting(true);
    setError('');
    try {
      const session = await sessionsAPI.create({
        mode,
        title: title || `${MODES.find((m) => m.id === mode)?.label} Practice`,
        topic: topic || title || 'General Practice',
        difficulty,
        interactionMode,
        resourceIds: selectedResources,
        config: {
          interviewType,
          targetRole,
        },
      });
      navigate(`/practice/${session._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Start Practice Session</h2>
        <p className="text-sm text-slate-400">
          Select a practice mode, attach relevant study materials, and interact via text or voice.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {MODES.map(({ id, label, desc, icon: Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`text-left rounded-xl p-4 border transition-all cursor-pointer ${
                active
                  ? 'bg-indigo-600/20 border-indigo-500 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Icon className={`w-5 h-5 mb-2 ${active ? 'text-indigo-400' : 'text-slate-400'}`} />
              <div className="font-semibold text-sm">{label}</div>
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">{desc}</p>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleStart} className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Session Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Node.js & System Design Mock Interview"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Focus Topic / Scenario</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., REST APIs, Caching, Conflict Resolution"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm text-white"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Interaction Mode</label>
            <select
              value={interactionMode}
              onChange={(e) => setInteractionMode(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm text-white"
            >
              <option value="mixed">Text & Voice</option>
              <option value="text">Text Only</option>
              <option value="voice">Voice Preferred</option>
            </select>
          </div>
          {mode === 'interview' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Interview Type</label>
              <select
                value={interviewType}
                onChange={(e) => setInterviewType(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm text-white"
              >
                <option value="mixed">HR + Technical</option>
                <option value="technical">Technical Only</option>
                <option value="hr">HR / Behavioral</option>
              </select>
            </div>
          )}
        </div>

        {mode === 'interview' && (
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Target Role</label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
        )}

        {resources.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Attach Reference Materials (Optional)
            </label>
            <div className="flex flex-wrap gap-2">
              {resources.map((res) => {
                const selected = selectedResources.includes(res._id);
                return (
                  <button
                    key={res._id}
                    type="button"
                    onClick={() => toggleResource(res._id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-indigo-600/30 border-indigo-400 text-indigo-200'
                        : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    {res.title} ({res.type.replace('_', ' ')})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={starting}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
        >
          {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          {starting ? 'Starting Session...' : 'Launch Practice Session'}
        </button>
      </form>
    </div>
  );
}
