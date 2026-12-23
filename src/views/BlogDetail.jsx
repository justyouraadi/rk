import React, { useEffect, useState } from "react";
import { api } from "@/api/apiClient";
import { ArrowLeft, Calendar, User, Loader2, BookOpen, ArrowRight } from "lucide-react";

export default function BlogDetail() {
    const [post, setPost] = useState(null);
    const [related, setRelated] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const slug = params.get("slug");
        if (!slug) {
            setLoading(false);
            return;
        }
        (async () => {
            setLoading(true);
            try {
                const list = await api.entities.BlogPost.filter({ is_published: true }, "-created_date", 100);
                const items = Array.isArray(list) ? list : [];
                const found = items.find((p) => p.slug === slug || p.id === slug) || null;
                setPost(found);
                if (found) {
                    document.title = found.seo_title || `${found.title} | RK Printers`;
                    setRelated(items.filter((p) => p.id !== found.id).slice(0, 3));
                }
            } catch (err) {
                console.error("Failed to load article:", err);
                setPost(null);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const formatDate = (p) => {
        const raw = p.publish_date || p.created_date || p.createdAt;
        if (!raw) return "";
        const d = new Date(raw);
        return isNaN(d.getTime()) ? String(raw) : d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
    };

    if (loading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-ink-soft">
                <Loader2 className="h-8 w-8 animate-spin text-rk-red" />
                <p className="text-sm">Loading article…</p>
            </div>
        );
    }

    if (!post) {
        return (
            <div className="mx-auto max-w-2xl px-4 py-24 text-center">
                <BookOpen className="h-12 w-12 text-ink-soft/40 mx-auto mb-3" />
                <h1 className="font-heading text-2xl font-bold text-ink">Article Not Found</h1>
                <p className="text-sm text-ink-soft mt-2">The blog post you are looking for may have been moved or unpublished.</p>
                <a href="/blog/" className="inline-flex items-center gap-2 mt-6 rounded-lg bg-rk-red px-5 py-2.5 text-sm font-semibold text-white">
                    <ArrowLeft className="h-4 w-4" /> Back to Blog
                </a>
            </div>
        );
    }

    const paragraphs = String(post.content || "")
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

    return (
        <div className="bg-surface min-h-screen py-10 px-4 sm:px-6">
            <article className="mx-auto max-w-3xl">
                <a href="/blog/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-rk-red mb-6">
                    <ArrowLeft className="h-4 w-4" /> Back to all articles
                </a>

                <div className="flex flex-wrap items-center gap-3 text-xs text-ink-soft mb-4">
                    {post.category && (
                        <span className="rounded-full bg-rk-red/10 text-rk-red px-3 py-1 font-semibold">
                            {post.category}
                        </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" /> {formatDate(post)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" /> {post.author || "RK Printers"}
                    </span>
                </div>

                <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink leading-tight">
                    {post.title}
                </h1>

                {post.featured_image && (
                    <div className="mt-8 rounded-2xl overflow-hidden border border-black/8 aspect-[16/9] bg-muted">
                        <img src={post.featured_image} alt={post.title} className="w-full h-full object-cover" />
                    </div>
                )}

                <div className="mt-8 space-y-5 text-base text-ink/85 leading-relaxed">
                    {paragraphs.map((block, i) => (
                        <p key={i} className="whitespace-pre-line">{block}</p>
                    ))}
                </div>

                <div className="mt-12 rounded-2xl bg-ink text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="font-heading font-bold text-xl">Ready to print your next project?</h2>
                        <p className="text-sm text-white/70 mt-1">Get a fast custom quote or explore our full range of printing services.</p>
                    </div>
                    <a
                        href="/get-quote/"
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rk-red px-5 py-2.5 text-sm font-semibold text-white shrink-0 hover:opacity-90 transition"
                    >
                        Get a Quote <ArrowRight className="h-4 w-4" />
                    </a>
                </div>
            </article>

            {related.length > 0 && (
                <section className="mx-auto max-w-5xl mt-16 pt-10 border-t border-black/10">
                    <h2 className="font-heading font-bold text-xl text-ink mb-6">More from RK Printers Blog</h2>
                    <div className="grid gap-5 sm:grid-cols-3">
                        {related.map((r) => (
                            <a
                                key={r.id}
                                href={`/blog-post/?slug=${encodeURIComponent(r.slug)}`}
                                className="rounded-xl bg-white border border-black/8 p-4 hover:shadow-md transition flex flex-col gap-2"
                            >
                                <span className="text-[11px] font-semibold text-rk-red">{r.category || "Article"}</span>
                                <h3 className="font-heading font-bold text-sm text-ink leading-snug">{r.title}</h3>
                                <span className="text-xs text-ink-soft mt-auto">{formatDate(r)}</span>
                            </a>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
