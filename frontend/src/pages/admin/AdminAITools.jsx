import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Shield, CheckCircle2, FileText, Plus } from 'lucide-react';

const AdminAITools = () => {
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState('Intermediate');
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState(1499);
  const [generatedContent, setGeneratedContent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const { addToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    API.get('/categories').then((res) => {
      if (res.data.success && res.data.categories.length > 0) {
        setCategories(res.data.categories);
        setCategoryId(res.data.categories[0]._id);
      }
    }).catch(() => {});
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!topic.trim() || loading) return;
    setLoading(true);

    try {
      const selectedCatName = categories.find((c) => c._id === categoryId)?.name || 'Technology';
      const res = await API.post('/ai/admin-generate', { title: topic, category: selectedCatName, level });
      if (res.data.success) {
        setGeneratedContent(res.data.generated);
        addToast('Course outline generated!', 'success');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Course outline generation failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePublishCourse = async () => {
    if (!generatedContent || publishing) return;
    if (!categoryId) {
      addToast('Create a category first in Courses & Categories.', 'error');
      return;
    }
    setPublishing(true);
    try {
      const formData = new FormData();
      formData.append('title', generatedContent.title || topic);
      formData.append('subtitle', generatedContent.subtitle || '');
      formData.append('description', generatedContent.description || '');
      formData.append('category', categoryId);
      formData.append('level', level);
      formData.append('price', price);
      if (generatedContent.learningObjectives) {
        formData.append('learningObjectives', JSON.stringify(generatedContent.learningObjectives));
      }
      if (generatedContent.tags) {
        formData.append('tags', JSON.stringify(generatedContent.tags));
      }

      const courseRes = await API.post('/courses', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (courseRes.data.success) {
        const courseId = courseRes.data.course._id;
        const mods = generatedContent.modules || [];
        for (let i = 0; i < mods.length; i += 1) {
          await API.post(`/courses/${courseId}/modules`, {
            title: mods[i].title,
            description: mods[i].description || '',
            order: i + 1,
          });
        }
        addToast('Course and modules published! Add lessons next.', 'success');
        navigate(`/admin/courses/${courseId}/curriculum`);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to publish course', 'error');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="space-y-1 border-b border-slate-200 dark:border-slate-800 pb-6">
        <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5" /> Curriculum Authoring
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          Course Outline Builder
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Draft structured course outlines, learning objectives, and module plans, then publish directly to your catalog.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleGenerate} className="lg:col-span-5 surface-card p-6 rounded-xl space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Outline Parameters
          </h3>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Course Subject / Topic</label>
            <input
              type="text"
              required
              placeholder="e.g. Docker & Kubernetes Microservices"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-blue-600 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white focus:outline-none"
              >
                {categories.length === 0 ? (
                  <option value="">No categories</option>
                ) : (
                  categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Target Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Price (INR)</label>
            <input
              type="number"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {loading ? 'Generating Draft...' : 'Generate Course Structure'}
          </button>
        </form>

        <div className="lg:col-span-7">
          {generatedContent ? (
            <div className="surface-card p-6 rounded-xl space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-[11px] bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-semibold px-2 py-0.5 rounded uppercase">
                    Draft Ready
                  </span>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white mt-2">{generatedContent.title}</h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">{generatedContent.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={handlePublishCourse}
                  disabled={publishing}
                  className="w-full sm:w-auto px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  {publishing ? 'Publishing...' : 'Create Course & Modules'}
                </button>
              </div>

              {generatedContent.description && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {generatedContent.description}
                </p>
              )}

              <div className="space-y-2">
                <h5 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Learning Objectives</h5>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {generatedContent.learningObjectives?.map((obj, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <h5 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Modules Outline</h5>
                <div className="space-y-2">
                  {generatedContent.modules?.map((m, i) => (
                    <div key={i} className="bg-slate-50 dark:bg-slate-900 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs sm:text-sm">
                      <span className="font-bold text-slate-900 dark:text-white block">{m.title}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{m.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="surface-card p-12 rounded-xl text-center text-slate-500 dark:text-slate-400 text-sm">
              Enter a subject on the left and click Generate to create a structured curriculum draft.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminAITools;
