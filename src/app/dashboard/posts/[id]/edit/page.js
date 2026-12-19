'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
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
import { apiFetch, getStoredUser, getToken } from '@/utils/api';
import { Sparkles, Image as ImageIcon, Tag, Calendar, Link2, FileText, Eye, CheckCircle2, Circle, Wand2 } from 'lucide-react';

const inputClass = "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10";
function slugify(text = '') { return text.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-'); }
function plainText(html = '') { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }

export default function EditDashboardPostPage() {
  const { id } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [categories, setCategories] = useState([]);
  const [preview, setPreview] = useState(false);
  const [post, setPost] = useState({ title:'', slug:'', excerpt:'', desc:'', img:'', category:'', tags:'', status:'published', scheduledAt:'' });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit, Underline, Blockquote, Heading.configure({ levels: [1,2,3,4] }), TextAlign.configure({ types: ['heading','paragraph'] }), TextStyle, Color, FontSize.configure(), Placeholder.configure({ placeholder: 'Polish your story...' })],
    editorProps: { attributes: { class: 'prose max-w-none focus:outline-none px-5 py-5 min-h-[360px] text-[17px] leading-8' } },
    onUpdate: ({ editor }) => setPost((p) => ({ ...p, desc: editor.getHTML() })),
  }, []);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/Categories`).then(r=>r.json()).then((d)=>setCategories(Array.isArray(d.categories)?d.categories:[])).catch(()=>{});
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const user = getStoredUser();
        const token = getToken();
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/post/${id}?userId=${encodeURIComponent(user?.username || '')}`, {
          headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load post');
        setPost({
          title: data.title || '',
          slug: data.slug || '',
          excerpt: data.excerpt || '',
          desc: data.desc || '',
          img: data.img || '',
          category: data.category || '',
          tags: Array.isArray(data.tags) ? data.tags.join(', ') : (data.tags || ''),
          status: data.status || 'published',
          scheduledAt: data.scheduledAt ? new Date(data.scheduledAt).toISOString().slice(0,16) : '',
        });
        editor?.commands.setContent(data.desc || '');
      } catch (e) {
        setMessage(e.message || 'Failed to load post');
      } finally {
        setLoading(false);
      }
    };
    if (id) load();
  }, [id, editor]);

  const words = useMemo(() => (plainText(post.desc).match(/\S+/g) || []).length, [post.desc]);
  const minutes = Math.max(1, Math.ceil(words / 220));
  const checklist = [
    { ok: post.title.trim().length >= 6, label: 'Clear title' },
    { ok: words >= 30, label: 'At least 30 words' },
    { ok: !!post.img.trim(), label: 'Cover image added' },
    { ok: !!post.category.trim(), label: 'Category selected' },
    { ok: post.excerpt.trim().length >= 20 || words >= 30, label: 'Excerpt ready' },
  ];
  const doneCount = checklist.filter((c) => c.ok).length;

  const applyTag = (value) => {
    const parts = String(post.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
    if (!parts.includes(value)) setPost({ ...post, tags: [...parts, value].join(', ') });
  };

  const save = async (nextStatus) => {
    setSaving(true);
    setMessage('');
    try {
      if (!post.title.trim()) throw new Error('Please add a title.');
      if (!plainText(post.desc)) throw new Error('Please add some content.');
      const status = nextStatus || post.status;
      await apiFetch(`/posts/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...post, status, scheduledAt: status === 'scheduled' ? post.scheduledAt : null }),
      });
      router.push(`/post/${id}`);
    } catch (e) {
      setMessage(e.message || 'Failed to save post');
    } finally {
      setSaving(false);
    }
  };

  const suggestedTags = ['nextjs', 'react', 'design', 'tips', 'tutorial', 'career', 'life', 'productivity'];

  return (
    <DashboardShell
      title="Edit story"
      subtitle="Refine your post, improve the details, and publish when it feels right."
      actions={<Link href="/dashboard/posts" className="rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50">Back to posts</Link>}
    >
      {message && <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${message.toLowerCase().includes('fail') || message.toLowerCase().includes('please') ? 'border-red-200 bg-red-50 text-red-700' : 'border-green-200 bg-green-50 text-green-800'}`}>{message}</div>}
      {loading ? <p className="text-stone-500">Loading post...</p> : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <div className="rounded-3xl border border-stone-200 bg-white p-5 md:p-6 shadow-sm">
              <label className="mb-2 block text-sm font-semibold text-stone-700">Post title</label>
              <input value={post.title} onChange={(e) => setPost({ ...post, title: e.target.value })} placeholder="Give your story a catchy title..." className="w-full rounded-2xl border border-stone-200 bg-stone-50/60 px-4 py-4 text-2xl md:text-3xl font-bold tracking-tight text-ink outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10" />
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white overflow-hidden shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-4 py-3 bg-stone-50/70">
                <div>
                  <p className="text-sm font-semibold text-ink flex items-center gap-2"><FileText className="h-4 w-4 text-accent" />Your story</p>
                  <p className="text-xs text-stone-500">Edit, format, and preview before saving.</p>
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
                  <h2 className="text-3xl font-bold tracking-tight text-ink">{post.title || 'Your title will appear here'}</h2>
                  <div className="article-body mt-5 text-[17px]" dangerouslySetInnerHTML={{ __html: post.desc || '<p class="text-stone-400">Start writing to see a preview...</p>' }} />
                </div>
              ) : (
                <div className="min-h-[360px] bg-white"><EditorContent editor={editor} /></div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 px-4 py-3 bg-stone-50/50 text-xs text-stone-500">
                <span>{words} words · {minutes} min read</span>
                <span className="capitalize">Status: {post.status || 'published'}</span>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-bold text-ink">Publish settings</p>
              <p className="mt-1 text-xs text-stone-500 mb-4">Update status and save your changes.</p>
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-stone-800">Status</label>
                  <select value={post.status} onChange={(e)=>setPost({...post,status:e.target.value})} className={inputClass}>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </div>
                {post.status === 'scheduled' && (
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-stone-800 flex items-center gap-2"><Calendar className="h-4 w-4 text-stone-500" />Schedule date & time</label>
                    <input type="datetime-local" value={post.scheduledAt} onChange={(e)=>setPost({...post,scheduledAt:e.target.value})} className={inputClass} />
                  </div>
                )}
                <div className="flex flex-col gap-2 pt-1">
                  <button disabled={saving} onClick={() => save(post.status)} className="btn-gradient rounded-full px-5 py-3 text-sm font-semibold text-white disabled:opacity-60 shadow-sm">{saving ? 'Saving...' : 'Save changes'}</button>
                  <button disabled={saving} onClick={() => save('draft')} className="rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60">Move to draft</button>
                  <Link href={`/post/${id}`} className="rounded-full border border-stone-200 px-5 py-2.5 text-center text-sm font-semibold text-stone-600 hover:bg-stone-50">View post</Link>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-4">
              <p className="text-sm font-bold text-ink">Story details</p>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-stone-800 flex items-center gap-2"><ImageIcon className="h-4 w-4 text-stone-500" />Cover image URL</label>
                <input value={post.img} onChange={(e)=>setPost({...post,img:e.target.value})} className={inputClass} placeholder="https://..." />
                {post.img ? <img src={post.img} alt="Cover preview" className="mt-3 h-36 w-full rounded-xl object-cover border border-stone-200 bg-stone-100" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : <div className="mt-3 flex h-28 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 text-sm text-stone-400">Add an image URL to see a preview</div>}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-stone-800">Category</label>
                <input list="cats" value={post.category} onChange={(e)=>setPost({...post,category:e.target.value})} className={inputClass} placeholder="Choose or type a category" />
                <datalist id="cats">{categories.map(c=><option key={c} value={c} />)}</datalist>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-stone-800 flex items-center gap-2"><Tag className="h-4 w-4 text-stone-500" />Tags</label>
                <input value={post.tags} onChange={(e)=>setPost({...post,tags:e.target.value})} className={inputClass} placeholder="nextjs, design, tips" />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {suggestedTags.map((t) => (
                    <button key={t} type="button" onClick={() => applyTag(t)} className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-semibold text-stone-600 hover:border-orange-200 hover:text-accent">+ {t}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-stone-800 flex items-center gap-2"><Link2 className="h-4 w-4 text-stone-500" />URL slug</label>
                <input value={post.slug} onChange={(e)=>setPost({...post,slug:slugify(e.target.value)})} className={inputClass} placeholder="my-post-title" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-stone-800">Excerpt</label>
                <textarea value={post.excerpt} onChange={(e)=>setPost({...post,excerpt:e.target.value})} className={inputClass} rows={3} placeholder="Write a short summary..." />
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
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
