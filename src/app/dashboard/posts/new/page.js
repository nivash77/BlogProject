'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import Heading from '@tiptap/extension-heading';
import Blockquote from '@tiptap/extension-blockquote';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import FontSize from '@tiptap/extension-font-size';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { apiFetch } from '@/utils/api';
import { Sparkles, Image as ImageIcon, Tag, Calendar, Link2, FileText, Eye, CheckCircle2, Circle, Wand2 } from 'lucide-react';

const inputClass = "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10";

function slugify(text = '') {
  return text.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
}
function plainText(html = '') {
  return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export default function NewStoryPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [excerpt, setExcerpt] = useState('');
  const [desc, setDesc] = useState('');
  const [img, setImg] = useState('');
  const [category, setCategory] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [isOtherCategory, setIsOtherCategory] = useState(false);
  const [tags, setTags] = useState('');
  const [status, setStatus] = useState('published');
  const [scheduledAt, setScheduledAt] = useState('');
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState(false);
  const pendingDraftDesc = useRef('');

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      Blockquote,
      Heading.configure({ levels: [1, 2, 3, 4] }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color,
      FontSize.configure(),
      Placeholder.configure({ placeholder: 'Tell your story... Write something people will enjoy reading.' }),
    ],
    editorProps: { attributes: { class: 'prose max-w-none focus:outline-none px-5 py-5 min-h-[360px] text-[17px] leading-8' } },
    onUpdate: ({ editor }) => setDesc(editor.getHTML()),
  });

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/Categories`).then(r => r.json()).then((d) => setCategories(Array.isArray(d.categories) ? d.categories : [])).catch(() => {});
  }, []);

  // Load local draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem('draft:new-post');
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        if (d.title) setTitle(d.title);
        if (d.slug) { setSlug(d.slug); setSlugTouched(true); }
        if (d.excerpt) setExcerpt(d.excerpt);
        if (d.img) setImg(d.img);
        if (d.category) setCategory(d.category);
        if (d.tags) setTags(d.tags);
        if (d.status) setStatus(d.status);
        if (d.desc) {
          setDesc(d.desc);
          pendingDraftDesc.current = d.desc;
          if (editor && editor.isEmpty) editor.commands.setContent(d.desc);
        }
      }
    } catch {}
  }, [editor]);

  useEffect(() => {
    if (editor && pendingDraftDesc.current && editor.isEmpty) {
      editor.commands.setContent(pendingDraftDesc.current);
    }
  }, [editor]);

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(title));
  }, [title, slugTouched]);

  // Autosave local draft
  useEffect(() => {
    const t = setTimeout(() => {
      try { localStorage.setItem('draft:new-post', JSON.stringify({ title, slug, excerpt, desc, img, category, tags, status })); } catch {}
    }, 600);
    return () => clearTimeout(t);
  }, [title, slug, excerpt, desc, img, category, tags, status]);

  const words = useMemo(() => (plainText(desc).match(/\S+/g) || []).length, [desc]);
  const minutes = Math.max(1, Math.ceil(words / 220));
  const finalCategory = isOtherCategory ? newCategory : category;
  const checklist = [
    { ok: title.trim().length >= 6, label: 'Add a clear title' },
    { ok: words >= 30, label: 'Write at least 30 words' },
    { ok: !!img.trim(), label: 'Add a cover image' },
    { ok: !!finalCategory.trim(), label: 'Choose a category' },
    { ok: excerpt.trim().length >= 20 || words >= 30, label: 'Add a short excerpt' },
  ];
  const doneCount = checklist.filter((c) => c.ok).length;

  const applyTag = (value) => {
    const parts = tags.split(',').map((t) => t.trim()).filter(Boolean);
    if (!parts.includes(value)) setTags([...parts, value].join(', '));
  };

  const save = async (nextStatus) => {
    setSaving(true);
    setMessage('');
    try {
      if (!title.trim()) throw new Error('Please add a title for your story.');
      if (!plainText(desc)) throw new Error('Write a little content before saving.');
      const payload = {
        title: title.trim(),
        slug: slug.trim() || slugify(title),
        excerpt: excerpt.trim(),
        desc,
        img: img.trim(),
        category: (finalCategory || 'General').trim(),
        tags,
        status: nextStatus,
        scheduledAt: nextStatus === 'scheduled' ? scheduledAt : null,
        date: new Date().toISOString().split('T')[0],
      };
      if (nextStatus === 'scheduled' && !scheduledAt) throw new Error('Pick a date and time to schedule this post.');
      const data = await apiFetch('/posts', { method: 'POST', body: JSON.stringify(payload) });
      localStorage.removeItem('draft:new-post');
      const id = data.post?._id;
      if (id) {
        router.push(`/post/${id}`);
      } else {
        router.push('/dashboard/posts');
      }
    } catch (e) {
      setMessage(e.message || 'Failed to save post');
    } finally {
      setSaving(false);
    }
  };

  const suggestedTags = ['nextjs', 'react', 'design', 'tips', 'tutorial', 'career', 'life', 'productivity'];

  return (
    <DashboardShell
      title="Write a new story"
      subtitle="Start with a title, pour your thoughts in, and publish when it feels right."
      actions={<Link href="/dashboard/posts" className="rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50">Back to posts</Link>}
    >
      <div className="mb-6 overflow-hidden rounded-3xl border border-orange-100 bg-gradient-to-r from-orange-50 via-amber-50 to-white p-5 md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-accent shadow-sm border border-orange-100"><Sparkles className="h-5 w-5" /></span>
            <div>
              <p className="text-lg font-bold tracking-tight text-ink">Your next great post starts here</p>
              <p className="mt-1 text-sm text-stone-600">Write freely first. You can save a draft anytime and polish it later.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white/80 border border-orange-100 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500">Ready to publish</p>
              <p className="mt-1 text-xl font-bold text-ink">{doneCount}/{checklist.length}</p>
            </div>
            <div className="rounded-2xl bg-white/80 border border-orange-100 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500">Reading time</p>
              <p className="mt-1 text-xl font-bold text-ink">{minutes} min</p>
            </div>
          </div>
        </div>
      </div>

      {message && <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${message.toLowerCase().includes('fail') || message.toLowerCase().includes('please') || message.toLowerCase().includes('pick') ? 'border-red-200 bg-red-50 text-red-700' : 'border-green-200 bg-green-50 text-green-800'}`}>{message}</div>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <div className="rounded-3xl border border-stone-200 bg-white p-5 md:p-6 shadow-sm">
            <label className="mb-2 block text-sm font-semibold text-stone-700">Post title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your story a catchy title..."
              className="w-full rounded-2xl border border-stone-200 bg-stone-50/60 px-4 py-4 text-2xl md:text-3xl font-bold tracking-tight text-ink outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
            />
            <p className="mt-2 text-xs text-stone-500">A good title is clear, specific, and makes people curious.</p>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white overflow-hidden shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-4 py-3 bg-stone-50/70">
              <div>
                <p className="text-sm font-semibold text-ink flex items-center gap-2"><FileText className="h-4 w-4 text-accent" />Your story</p>
                <p className="text-xs text-stone-500">Write, format, and make it yours.</p>
              </div>
              <button type="button" onClick={() => setPreview((v) => !v)} className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50">
                <Eye className="h-3.5 w-3.5" />{preview ? 'Back to editor' : 'Preview'}
              </button>
            </div>

            {editor && !preview && (
              <div className="flex flex-wrap gap-2 border-b border-stone-200 px-4 py-3">
                {[
                  ['B', () => editor.chain().focus().toggleBold().run(), editor.isActive('bold'), 'font-bold'],
                  ['I', () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic'), 'italic'],
                  ['U', () => editor.chain().focus().toggleUnderline().run(), editor.isActive('underline'), 'underline'],
                  ['H2', () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor.isActive('heading', { level: 2 }), ''],
                  ['H3', () => editor.chain().focus().toggleHeading({ level: 3 }).run(), editor.isActive('heading', { level: 3 }), ''],
                  ['List', () => editor.chain().focus().toggleBulletList().run(), editor.isActive('bulletList'), ''],
                  ['Quote', () => editor.chain().focus().toggleBlockquote().run(), editor.isActive('blockquote'), ''],
                  ['Undo', () => editor.chain().focus().undo().run(), false, ''],
                  ['Redo', () => editor.chain().focus().redo().run(), false, ''],
                ].map(([label, action, active, extra]) => (
                  <button key={label} type="button" onClick={action} className={`rounded-lg border px-2.5 py-1.5 text-sm transition ${active ? 'border-orange-200 bg-orange-50 text-accent' : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'} ${extra}`}>{label}</button>
                ))}
              </div>
            )}

            {preview ? (
              <div className="p-5 md:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-400 mb-3">Preview</p>
                <h2 className="text-3xl font-bold tracking-tight text-ink">{title || 'Your title will appear here'}</h2>
                <div className="article-body mt-5 text-[17px]" dangerouslySetInnerHTML={{ __html: desc || '<p class="text-stone-400">Start writing to see a preview...</p>' }} />
              </div>
            ) : (
              <div className="min-h-[360px] bg-white">
                <EditorContent editor={editor} />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 px-4 py-3 bg-stone-50/50 text-xs text-stone-500">
              <span>{words} words · {minutes} min read</span>
              <span className="text-green-700">Draft auto-saved on this device</span>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-ink">Publish settings</p>
            <p className="mt-1 text-xs text-stone-500 mb-4">Choose how and when your story goes live.</p>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-stone-800">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
                  <option value="published">Publish now</option>
                  <option value="draft">Save as draft</option>
                  <option value="scheduled">Schedule for later</option>
                </select>
              </div>
              {status === 'scheduled' && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-stone-800 flex items-center gap-2"><Calendar className="h-4 w-4 text-stone-500" />Schedule date & time</label>
                  <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className={inputClass} />
                </div>
              )}
              <div className="flex flex-col gap-2 pt-1">
                <button disabled={saving} onClick={() => save(status)} className="btn-gradient rounded-full px-5 py-3 text-sm font-semibold text-white disabled:opacity-60 shadow-sm">
                  {saving ? 'Saving...' : status === 'draft' ? 'Save draft' : status === 'scheduled' ? 'Schedule post' : 'Publish story'}
                </button>
                {status !== 'draft' && <button disabled={saving} onClick={() => save('draft')} className="rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60">Save as draft instead</button>}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-4">
            <p className="text-sm font-bold text-ink">Story details</p>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-800 flex items-center gap-2"><ImageIcon className="h-4 w-4 text-stone-500" />Cover image URL</label>
              <input value={img} onChange={(e) => setImg(e.target.value)} className={inputClass} placeholder="https://..." />
              {img ? (
                <img src={img} alt="Cover preview" className="mt-3 h-36 w-full rounded-xl object-cover border border-stone-200 bg-stone-100" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              ) : (
                <div className="mt-3 flex h-28 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 text-sm text-stone-400">Add an image URL to see a preview</div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-800">Category</label>
              <select value={isOtherCategory ? 'Other' : category} onChange={(e) => { const v = e.target.value; if (v === 'Other') { setIsOtherCategory(true); setCategory(''); } else { setIsOtherCategory(false); setCategory(v); } }} className={inputClass}>
                <option value="">Choose a category</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                <option value="Other">Other / new category</option>
              </select>
              {isOtherCategory && <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className={`${inputClass} mt-2`} placeholder="Type a new category name" />}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-800 flex items-center gap-2"><Tag className="h-4 w-4 text-stone-500" />Tags</label>
              <input value={tags} onChange={(e) => setTags(e.target.value)} className={inputClass} placeholder="nextjs, design, tips" />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {suggestedTags.map((t) => (
                  <button key={t} type="button" onClick={() => applyTag(t)} className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-semibold text-stone-600 hover:border-orange-200 hover:text-accent">+ {t}</button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-800 flex items-center gap-2"><Link2 className="h-4 w-4 text-stone-500" />URL slug</label>
              <input value={slug} onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }} className={inputClass} placeholder="my-post-title" />
              <p className="mt-1 text-xs text-stone-500">Used in the link. Keep it short and clear.</p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-800">Excerpt</label>
              <textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className={inputClass} rows={3} placeholder="Write a short summary that makes readers want to click..." />
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-ink flex items-center gap-2"><Wand2 className="h-4 w-4 text-accent" />Publishing checklist</p>
            <div className="mt-3 space-y-2.5">
              {checklist.map((item) => (
                <div key={item.label} className="flex items-center gap-2.5 text-sm">
                  {item.ok ? <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" /> : <Circle className="h-4 w-4 text-stone-300 shrink-0" />}
                  <span className={item.ok ? 'text-stone-700' : 'text-stone-500'}>{item.label}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-stone-500">Tip: a strong cover image and a clear title make a big difference.</p>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
