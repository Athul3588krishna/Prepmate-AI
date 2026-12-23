import { useEffect, useState } from 'react';
import { FileText, Trash2, Upload, Plus } from 'lucide-react';
import { resourcesAPI } from '../services/api.js';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/StatusStates.jsx';

export default function ResourcesPage() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState('');
  const [type, setType] = useState('study_material');
  const [textContent, setTextContent] = useState('');
  const [file, setFile] = useState(null);

  const fetchResources = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await resourcesAPI.list();
      setResources(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    setUploading(true);
    setError('');
    try {
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('title', title || file.name);
        fd.append('type', type);
        await resourcesAPI.upload(fd);
      } else {
        await resourcesAPI.createText({ title, type, textContent });
      }
      setTitle('');
      setTextContent('');
      setFile(null);
      await fetchResources();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await resourcesAPI.remove(id);
      setResources((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">My Learning Resources</h2>
        <p className="text-sm text-slate-400">
          Upload resumes, job descriptions, syllabus notes, or presentation slides. Resources are strictly private to your account.
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchResources} />}

      <form onSubmit={handleUpload} className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Resource Title</label>
            <input
              type="text"
              required={!file}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Backend Engineer Resume or OS Syllabus"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Resource Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            >
              <option value="resume">Resume</option>
              <option value="job_description">Job Description</option>
              <option value="presentation">Presentation Slides</option>
              <option value="syllabus">Syllabus</option>
              <option value="study_material">Study Material</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Upload File (PDF, DOCX, TXT, MD)</label>
            <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-slate-950 p-4 text-sm text-slate-300 hover:border-indigo-500 cursor-pointer">
              <Upload className="w-4 h-4 text-indigo-400" />
              <span>{file ? file.name : 'Choose a document'}</span>
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Or Paste Text / Slide Notes</label>
            <textarea
              rows={3}
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="Paste resume summary, job requirements, or Slide 1: ... Slide 2: ..."
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={uploading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-sm font-semibold text-white cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {uploading ? 'Processing & Indexing...' : 'Add Resource'}
        </button>
      </form>

      {loading ? (
        <LoadingSpinner label="Loading your resources..." />
      ) : resources.length === 0 ? (
        <EmptyState
          title="No resources uploaded yet"
          description="Add a resume, study guide, or presentation above to enable context-aware AI questions and concept coverage evaluation."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {resources.map((res) => (
            <div key={res._id} className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <FileText className="w-4 h-4 shrink-0" />
                    <span className="text-xs uppercase tracking-wider font-semibold">{res.type.replace('_', ' ')}</span>
                  </div>
                  <button
                    onClick={() => handleDelete(res._id)}
                    className="text-slate-500 hover:text-rose-400 cursor-pointer"
                    title="Delete resource"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="font-semibold text-white mt-2 truncate">{res.title}</h3>
                <p className="text-xs text-slate-400 mt-1 truncate">{res.originalFileName}</p>
              </div>
              <div className="text-xs text-slate-500 pt-2 border-t border-slate-800 flex justify-between">
                <span>Added {new Date(res.createdAt).toLocaleDateString()}</span>
                {res.slides?.length > 0 && <span>{res.slides.length} slides</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
