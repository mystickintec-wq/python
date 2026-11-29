import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flag,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { DiscussionCategory } from '../types';

interface CommunityQAProps {
  dayNumber: number;
}

const CATEGORIES: { key: DiscussionCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'question', label: 'Questions' },
  { key: 'solution', label: 'Solutions' },
  { key: 'project', label: 'Project Help' },
  { key: 'bug', label: 'Bug Help' },
];

export const CommunityQA: React.FC<CommunityQAProps> = ({ dayNumber }) => {
  const {
    firebaseUser,
    isInstructorOrAdmin,
    discussions,
    discussionReplies,
    createDiscussionPost,
    deleteDiscussionPost,
    reportDiscussionPost,
    createDiscussionReply,
    deleteDiscussionReply,
    markBestAnswer,
    openAuthModal,
  } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<DiscussionCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newCategory, setNewCategory] = useState<DiscussionCategory>('question');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [posting, setPosting] = useState(false);

  const dayPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return discussions.filter((post) => {
      if (post.dayNumber !== dayNumber) return false;
      const cat = post.category || 'question';
      if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
      if (q && !post.title.toLowerCase().includes(q) && !post.body.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [discussions, dayNumber, categoryFilter, searchQuery]);

  const repliesByPost = useMemo(() => {
    const map: Record<string, typeof discussionReplies> = {};
    for (const r of discussionReplies) {
      if (!map[r.postId]) map[r.postId] = [];
      map[r.postId].push(r);
    }
    return map;
  }, [discussionReplies]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setPosting(true);
    await createDiscussionPost(dayNumber, title, body, newCategory);
    setTitle('');
    setBody('');
    setPosting(false);
  };

  const handleReply = async (postId: string) => {
    const text = (replyDrafts[postId] || '').trim();
    if (!text) return;
    await createDiscussionReply(postId, text);
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  return (
    <div className="space-y-6">
      {/* Search & Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategoryFilter(c.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                categoryFilter === c.key
                  ? 'bg-[#D4A84B] text-[#060E1F] font-semibold'
                  : 'border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#D4A84B]/60'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Day Q&A..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0A1428] text-xs text-[#0A1931] dark:text-slate-100 focus:outline-none focus:border-[#D4A84B]"
          />
        </div>
      </div>

      {/* New Post Composer */}
      {firebaseUser ? (
        <form
          onSubmit={(e) => void handleCreatePost(e)}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display font-bold text-sm text-[#0A1931] dark:text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#D4A84B]" />
              Ask a Question or Share a Solution for Day {dayNumber}
            </h4>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as DiscussionCategory)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] text-xs text-[#0A1931] dark:text-slate-200"
            >
              <option value="question">Question</option>
              <option value="solution">Solution Share</option>
              <option value="project">Project Help</option>
              <option value="bug">Bug Help</option>
            </select>
          </div>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Concise topic title..."
            className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] text-sm text-[#0A1931] dark:text-slate-100 focus:outline-none focus:border-[#D4A84B]"
          />

          <textarea
            required
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Describe your Python question, share a clean approach, or paste a snippet..."
            className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] text-sm text-[#0A1931] dark:text-slate-100 focus:outline-none focus:border-[#D4A84B]"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={posting}
              className="px-4 py-2 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              Post Thread
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Sign in to ask questions, post solutions, and reply to peers on Day {dayNumber}.
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="px-4 py-2 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] font-semibold text-xs cursor-pointer"
          >
            Sign In to Participate
          </button>
        </div>
      )}

      {/* Threads List */}
      {dayPosts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No community threads yet for this filter. Start the first discussion above!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {dayPosts.map((post) => {
            const replies = repliesByPost[post.id] || [];
            const canSelectBest =
              Boolean(firebaseUser && (firebaseUser.uid === post.userId || isInstructorOrAdmin));
            const canDeletePost =
              Boolean(firebaseUser && (firebaseUser.uid === post.userId || isInstructorOrAdmin));

            return (
              <div
                key={post.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="uppercase tracking-wider font-semibold text-[#B48425] dark:text-[#E4BA5E]">
                        {post.category || 'question'}
                      </span>
                      <span>·</span>
                      <span className="font-medium text-[#0A1931] dark:text-slate-200">
                        {post.authorName}
                      </span>
                      {post.bestAnswerReplyId && (
                        <>
                          <span>·</span>
                          <span className="text-[#059669] dark:text-[#5FFFA8] font-semibold inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Answered
                          </span>
                        </>
                      )}
                    </div>
                    <h5 className="font-display font-bold text-base text-[#0A1931] dark:text-white">
                      {post.title}
                    </h5>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {firebaseUser && !post.reported && (
                      <button
                        type="button"
                        onClick={() => void reportDiscussionPost(post.id)}
                        title="Report inappropriate content"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canDeletePost && (
                      <button
                        type="button"
                        onClick={() => void deleteDiscussionPost(post.id)}
                        title="Delete thread"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {post.body}
                </p>

                {/* Replies */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  {replies.map((reply) => {
                    const isBest = post.bestAnswerReplyId === reply.id;
                    const canDeleteReply = Boolean(
                      firebaseUser && (firebaseUser.uid === reply.userId || isInstructorOrAdmin)
                    );
                    return (
                      <div
                        key={reply.id}
                        className={`rounded-lg p-3.5 border text-sm space-y-1.5 ${
                          isBest
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800'
                            : 'bg-slate-50 dark:bg-[#071022] border-slate-200/80 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#0A1931] dark:text-slate-100">
                              {reply.authorName}
                            </span>
                            {(reply.authorRole === 'admin' || reply.authorRole === 'instructor') && (
                              <span className="inline-flex items-center gap-1 text-[#B48425] dark:text-[#E4BA5E] font-medium">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                {reply.authorRole === 'admin' ? 'Admin' : 'Instructor'}
                              </span>
                            )}
                            {reply.isVerifiedAnswer && (
                              <span className="inline-flex items-center gap-1 text-[#059669] dark:text-[#5FFFA8] font-semibold">
                                · Verified Answer
                              </span>
                            )}
                            {isBest && (
                              <span className="inline-flex items-center gap-1 text-[#059669] dark:text-[#5FFFA8] font-semibold">
                                <Award className="w-3.5 h-3.5" /> Best Answer
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {canSelectBest && !isBest && (
                              <button
                                type="button"
                                onClick={() => void markBestAnswer(post.id, reply.id)}
                                className="text-xs text-slate-500 hover:text-[#059669] dark:hover:text-[#5FFFA8] font-medium"
                              >
                                Mark Best Answer
                              </button>
                            )}
                            {canDeleteReply && (
                              <button
                                type="button"
                                onClick={() => void deleteDiscussionReply(reply.id)}
                                className="text-slate-400 hover:text-rose-500"
                                title="Delete reply"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                          {reply.body}
                        </p>
                      </div>
                    );
                  })}

                  {/* Reply Input */}
                  {firebaseUser && (
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={replyDrafts[post.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            void handleReply(post.id);
                          }
                        }}
                        placeholder="Write a helpful reply..."
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] text-xs text-[#0A1931] dark:text-slate-100 focus:outline-none focus:border-[#D4A84B]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleReply(post.id)}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-[#112447] hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
