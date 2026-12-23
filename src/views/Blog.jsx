import React, { useEffect, useState } from "react";
import { api } from "@/api/apiClient";
import { Search, Calendar, User, ArrowRight, Loader2, BookOpen } from "lucide-react";

export default function Blog() {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("ALL");

    useEffect(() => {
        (async () => {
            setLoading(true);
            try {
                const list = await api.entities.BlogPost.filter({ is_published: true }, "-created_date", 100);
                setPosts(Array.isArray(list) ? list : []);
            } catch (err) {
                console.error("Failed to load blog posts:", err);
                setPosts([]);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const categories = ["ALL", ...Array.from(new Set(posts.map((p) => p.category).filter(Boolean)))];

    const filtered = posts.filter((p) => {
        const matchCat = category === "ALL" || p.category === category;
        const q = search.trim().toLowerCase();
        const matchSearch =
            !q ||
            (p.title || "").toLowerCase().includes(q) ||
            (p.category || "").toLowerCase().includes(q) ||
            (p.content || "").toLowerCase().includes(q);
        return matchCat && matchSearch;
    });

    const formatDate = (p) => {
        const raw = p.publish_date || p.created_date || p.createdAt;
        if (!raw) return "";
        const d = new Date(raw);
        return isNaN(d.getTime()) ? String(raw) : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    };

    const getExcerpt = (text = "", len = 140) => {
        const clean = String(text).replace(/\s+/g, " ").trim();
        return clean.length > len ? `${clean.slice(0, len)}…` : clean;
    };

    return (
        <div className="bg-surface min-h-screen">
            <section className="bg-ink text-white py-16 px-4 sm:px-6">
                <div className="mx-auto max-w-5xl text-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-white/90 mb-4">
                        <BookOpen className="h-3.5 w-3.5 text-rk-red" /> Printing Guides & Insights
                    </span>
                    <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight">
                        RK Printers Blog
                    </h1>
                    <p className="mt-4 text-white/70 text-sm sm:text-base max-w-2xl mx-auto">
                        Practical tips on paper GSM, CMYK pre-press setup, business branding, and packaging design.
                    </p>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
                <div className="flex flex-col md:flex-row gap-4 md:items-center md:justify-between mb-8">
                    <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setCategory(cat)}
                                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                                    category === cat
                                        ? "bg-rk-red text-white shadow-sm"
                                        : "bg-white text-ink-soft border border-black/10 hover:border-rk-red/40 hover:text-ink"
                                }`}
                            >
                                {cat === "ALL" ? "All Articles" : cat}
                            </button>
                        ))}
                    </div>
                    <div className="relative w-full md:w-72">
                        <Search className="h-4 w-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search articles..."
                            className="w-full rounded-lg border border-black/10 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-rk-red"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="py-24 flex flex-col items-center justify-center gap-3 text-ink-soft">
                        <Loader2 className="h-8 w-8 animate-spin text-rk-red" />
                        <p className="text-sm">Loading articles…</p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-black/8 py-20 text-center px-4">
                        <BookOpen className="h-10 w-10 text-ink-soft/40 mx-auto mb-3" />
                        <h2 className="font-heading font-bold text-lg text-ink">No articles found</h2>
                        <p className="text-sm text-ink-soft mt-1">
                            {search || category !== "ALL"
                                ? "Try clearing your search or selecting another category."
                                : "New printing guides and tips are coming soon."}
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {filtered.map((post) => (
                            <article
                                key={post.id}
                                className="group rounded-2xl bg-white border border-black/8 overflow-hidden flex flex-col hover:shadow-lg transition-shadow"
                            >
                                <a href={`/blog-post/?slug=${encodeURIComponent(post.slug)}`} className="block aspect-[16/10] bg-muted overflow-hidden">
                                    {post.featured_image ? (
                                        <img
                                            src={post.featured_image}
                                            alt={post.title}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            loading="lazy"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-ink-soft/40">
                                            <BookOpen className="h-12 w-12" />
                                        </div>
                                    )}
                                </a>
                                <div className="p-5 flex-1 flex flex-col">
                                    <div className="flex items-center justify-between gap-2 text-[11px] text-ink-soft mb-2.5">
                                        {post.category && (
                                            <span className="rounded-full bg-rk-red/10 text-rk-red px-2.5 py-0.5 font-semibold">
                                                {post.category}
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="h-3 w-3" /> {formatDate(post)}
                                        </span>
                                    </div>
                                    <h2 className="font-heading font-bold text-lg text-ink leading-snug mb-2 group-hover:text-rk-red transition-colors">
                                        <a href={`/blog-post/?slug=${encodeURIComponent(post.slug)}`}>
                                            {post.title}
                                        </a>
                                    </h2>
                                    <p className="text-sm text-ink-soft leading-relaxed flex-1">
                                        {post.seo_description || getExcerpt(post.content)}
                                    </p>
                                    <div className="mt-4 pt-4 border-t border-black/5 flex items-center justify-between text-xs">
                                        <span className="inline-flex items-center gap-1 text-ink-soft">
                                            <User className="h-3.5 w-3.5" /> {post.author || "RK Printers"}
                                        </span>
                                        <a
                                            href={`/blog-post/?slug=${encodeURIComponent(post.slug)}`}
                                            className="inline-flex items-center gap-1 font-semibold text-rk-red hover:underline"
                                        >
                                            Read More <ArrowRight className="h-3.5 w-3.5" />
                                        </a>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
