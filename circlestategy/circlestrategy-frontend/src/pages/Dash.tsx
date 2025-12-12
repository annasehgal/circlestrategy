import { useEffect, useMemo, useState } from "react";
import "../Dash.css";
import api from "../api/axios";
import axios from "axios";

type Me = { username: string; is_staff: boolean };

type Community = {
  id: number;
  name: string;
  joined: boolean;
  score?: number;
};

type Post = {
  id: number;
  communityId: number;
  author: string;
  title: string;
  body: string;
  createdAt: string;
  commentsCount?: number;
};

type Comment = {
  id: number;
  post: number;
  parent: number | null;
  author: string;
  body: string;
  createdAt: string;
};

type CommentNode = Comment & { children: CommentNode[] };

type FeedFilter = "my" | "all";

const safeFormatTime = (s: string) => {
  const d = new Date(s);
  return isNaN(d.getTime()) ? s : d.toLocaleString();
};

const buildCommentTree = (comments: Comment[]): CommentNode[] => {
  const map = new Map<number, CommentNode>();
  const roots: CommentNode[] = [];

  const sorted = [...comments].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  sorted.forEach((c) => map.set(c.id, { ...c, children: [] }));

  map.forEach((node) => {
    if (node.parent) {
      const p = map.get(node.parent);
      if (p) p.children.push(node);
      else roots.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
};

const errText = (e: unknown) => {
  if (axios.isAxiosError(e)) {
    const status = e.response?.status;
    const data = e.response?.data;
    const detail = typeof data === "string" ? data : data ? JSON.stringify(data) : "";
    return `${status ?? ""} ${detail}`.trim();
  }
  return String(e);
};

const Dash = () => {
  const [me, setMe] = useState<Me | null>(null);

  const [communities, setCommunities] = useState<Community[]>([]);
  const [recommended, setRecommended] = useState<Community[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);

  const [loading, setLoading] = useState(true);

  const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("my");

  const [isComposing, setIsComposing] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState("");
  const [newPostBody, setNewPostBody] = useState("");
  const [composeCommunityId, setComposeCommunityId] = useState<number | null>(null);

  const [communityNameInput, setCommunityNameInput] = useState("");

  const [applyingPost, setApplyingPost] = useState<Post | null>(null);
  const [applyText, setApplyText] = useState("");
  const [applyResult, setApplyResult] = useState("");

  const [openDiscussion, setOpenDiscussion] = useState<Set<number>>(new Set());
  const [commentsByPost, setCommentsByPost] = useState<Record<number, Comment[]>>({});
  const [commentDraftByPost, setCommentDraftByPost] = useState<Record<number, string>>({});
  const [replyDraftByComment, setReplyDraftByComment] = useState<Record<number, string>>({});
  const [replyingToComment, setReplyingToComment] = useState<Record<number, boolean>>({});

  const refreshMe = async () => {
    const res = await api.get("/auth/user/");
    setMe({ username: res.data.username, is_staff: !!res.data.is_staff });
  };

  const refreshCommunities = async () => {
    const res = await api.get<Community[]>("/communities/");
    setCommunities(res.data);
  };

  const refreshRecommended = async () => {
    const res = await api.get<Community[]>("/communities/recommended/?k=6");
    setRecommended(res.data);
  };

  const refreshPosts = async () => {
    const res = await api.get<Post[]>("/posts/");
    setPosts(res.data);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      await Promise.allSettled([refreshMe(), refreshCommunities(), refreshRecommended(), refreshPosts()]);
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async (postId: number) => {
    const res = await api.get<Comment[]>(`/comments/?postId=${postId}`);
    setCommentsByPost((prev) => ({ ...prev, [postId]: res.data }));
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recScore = useMemo(() => {
    const m: Record<number, number> = {};
    for (const c of recommended) m[c.id] = c.score ?? 0;
    return m;
  }, [recommended]);

  const filteredCommunities = useMemo(() => {
    const term = searchTerm.toLowerCase();
    if (!term) return communities;
    return communities.filter((c) => c.name.toLowerCase().includes(term));
  }, [communities, searchTerm]);

  const myCommunities = filteredCommunities.filter((c) => c.joined);

  const otherCommunities = useMemo(() => {
    return filteredCommunities
      .filter((c) => !c.joined)
      .sort(
        (a, b) =>
          (recScore[b.id] ?? 0) - (recScore[a.id] ?? 0) || a.name.localeCompare(b.name)
      );
  }, [filteredCommunities, recScore]);

  const canSeeCommunity = (communityId: number) => {
    if (me?.is_staff) return true;
    return communities.find((c) => c.id === communityId)?.joined ?? false;
  };

  const filteredPosts = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return posts.filter((post) => {
      if (!canSeeCommunity(post.communityId)) return false;

      const matchesSearch =
        !term ||
        post.title.toLowerCase().includes(term) ||
        post.body.toLowerCase().includes(term) ||
        post.author.toLowerCase().includes(term);

      const matchesSelected = selectedCommunityId === null || post.communityId === selectedCommunityId;

      // backend already enforces community-only; keep the toggle UI
      const matchesFeed = feedFilter === "all" ? true : true;

      return matchesSearch && matchesSelected && matchesFeed;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts, selectedCommunityId, searchTerm, feedFilter, communities, me]);

  // ---- membership (toggle endpoint) ----
  const joinOrLeaveCommunity = async (id: number) => {
    try {
      const res = await api.post<{ id: number; joined: boolean }>(`/communities/${id}/join/`);

      if (typeof res.data?.joined === "boolean") {
        setCommunities((prev) => prev.map((c) => (c.id === id ? { ...c, joined: res.data.joined } : c)));
        setRecommended((prev) => prev.map((c) => (c.id === id ? { ...c, joined: res.data.joined } : c)));
        if (!res.data.joined && selectedCommunityId === id) setSelectedCommunityId(null);
      }

      await Promise.allSettled([refreshCommunities(), refreshRecommended(), refreshPosts()]);
    } catch (e) {
      console.error("join/leave error:", e);
      alert(`Could not update community membership. ${errText(e)}`);
    }
  };

  // wrappers so ❤️ never accidentally "toggles off" due to stale state
  const joinCommunity = async (id: number) => {
    const isJoined = communities.find((c) => c.id === id)?.joined ?? false;
    if (isJoined) return;
    await joinOrLeaveCommunity(id);
  };

  const leaveCommunity = async (id: number) => {
    const isJoined = communities.find((c) => c.id === id)?.joined ?? false;
    if (!isJoined) return;
    await joinOrLeaveCommunity(id);
  };

  const handleCreateCommunity = async () => {
    const name = communityNameInput.trim();
    if (!name) return;

    try {
      await api.post("/communities/", { name, description: "" });
      setCommunityNameInput("");
      await Promise.allSettled([refreshCommunities(), refreshRecommended()]);
    } catch (e) {
      console.error(e);
      alert(`Could not create community. ${errText(e)}`);
    }
  };

  const handleCreatePost = async () => {
    if (!newPostTitle.trim() || !newPostBody.trim()) return;

    const targetCommunityId = composeCommunityId ?? selectedCommunityId ?? (myCommunities[0]?.id ?? null);
    if (!targetCommunityId) {
      alert("Join a community first.");
      return;
    }

    try {
      await api.post("/posts/", {
        community: targetCommunityId,
        title: newPostTitle.trim(),
        body: newPostBody.trim(),
      });

      setNewPostTitle("");
      setNewPostBody("");
      setIsComposing(false);
      setComposeCommunityId(null);

      await refreshPosts();
    } catch (e) {
      console.error(e);
      alert(`Could not create post. ${errText(e)}`);
    }
  };

  const toggleDiscussion = async (postId: number) => {
    const next = new Set(openDiscussion);
    if (next.has(postId)) {
      next.delete(postId);
      setOpenDiscussion(next);
      return;
    }
    next.add(postId);
    setOpenDiscussion(next);

    try {
      await fetchComments(postId);
    } catch (e) {
      console.error(e);
      alert(`Could not load comments. ${errText(e)}`);
    }
  };

  const addComment = async (postId: number, body: string, parent: number | null) => {
    if (!body.trim()) return;

    try {
      await api.post("/comments/", { post: postId, parent, body: body.trim() });
      await Promise.allSettled([fetchComments(postId), refreshPosts()]);
    } catch (e) {
      console.error(e);
      alert(`Could not comment. ${errText(e)}`);
      return;
    }

    if (parent) {
      setReplyDraftByComment((prev) => ({ ...prev, [parent]: "" }));
      setReplyingToComment((prev) => ({ ...prev, [parent]: false }));
    } else {
      setCommentDraftByPost((prev) => ({ ...prev, [postId]: "" }));
    }
  };

  const canDeleteComment = (c: Comment) => {
    if (!me) return false;
    return me.is_staff || c.author === me.username;
  };

  const removeComment = async (postId: number, commentId: number) => {
    try {
      await api.delete(`/comments/${commentId}/`);
      await Promise.allSettled([fetchComments(postId), refreshPosts()]);
    } catch (e) {
      console.error(e);
      alert(`Delete comment failed. ${errText(e)}`);
    }
  };

  const renderCommentNodes = (postId: number, nodes: CommentNode[], depth = 0) =>
    nodes.map((c) => (
      <div key={c.id} style={{ marginLeft: depth * 16, padding: "8px 0" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <strong>{c.author}</strong>
          <span style={{ fontSize: 12, opacity: 0.7 }}>{safeFormatTime(c.createdAt)}</span>
          {canDeleteComment(c) && (
            <button type="button" className="delete-btn" onClick={() => removeComment(postId, c.id)}>
              🗑
            </button>
          )}
        </div>

        <div style={{ marginTop: 4 }}>{c.body}</div>

        <div style={{ marginTop: 6 }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setReplyingToComment((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
          >
            Reply
          </button>
        </div>

        {replyingToComment[c.id] && (
          <div style={{ marginTop: 8 }}>
            <textarea
              placeholder="Write a reply..."
              value={replyDraftByComment[c.id] ?? ""}
              onChange={(e) => setReplyDraftByComment((prev) => ({ ...prev, [c.id]: e.target.value }))}
            />
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              <button type="button" className="btn-primary" onClick={() => addComment(postId, replyDraftByComment[c.id] ?? "", c.id)}>
                Reply
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setReplyingToComment((prev) => ({ ...prev, [c.id]: false }))}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {c.children.length > 0 && (
          <div style={{ marginTop: 6 }}>{renderCommentNodes(postId, c.children, depth + 1)}</div>
        )}
      </div>
    ));

  const rowStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  };

  if (loading) return <div className="container mt-4">Loading dashboard...</div>;

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <h3 style={{ marginTop: 0 }}>My Communities</h3>

        <ul>
          {myCommunities.length === 0 ? (
            <li style={{ opacity: 0.7 }}>No joined communities yet.</li>
          ) : (
            myCommunities.map((c) => (
              <li
                key={c.id}
                className={selectedCommunityId === c.id ? "active-community" : ""}
                style={rowStyle}
              >
                <span style={{ flex: 1, cursor: "pointer" }} onClick={() => setSelectedCommunityId(c.id)}>
                  {c.name}
                </span>
                <button
                  type="button"
                  className="leave-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    leaveCommunity(c.id);
                  }}
                >
                  ❌
                </button>
              </li>
            ))
          )}
        </ul>

        <h4 className="sidebar-subheading">Suggested for you</h4>
        {recommended.length === 0 ? (
          <p style={{ opacity: 0.7 }}>(Complete questionnaire for better matches)</p>
        ) : (
          <ul>
            {recommended.slice(0, 6).map((c) => {
              const joinedNow = communities.find((x) => x.id === c.id)?.joined ?? c.joined;
              return (
                <li key={c.id} style={rowStyle}>
                  <span style={{ flex: 1, cursor: "pointer" }} onClick={() => setSelectedCommunityId(c.id)}>
                    {c.name}{" "}
                    <small style={{ opacity: 0.7 }}>
                      (score {typeof c.score === "number" ? c.score.toFixed(2) : "—"})
                    </small>
                  </span>
                  {joinedNow ? (
                    <button
                      type="button"
                      className="leave-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        leaveCommunity(c.id);
                      }}
                    >
                      ❌
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="heart-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        joinCommunity(c.id);
                      }}
                    >
                      ❤️
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <h4 className="sidebar-subheading">Discover Communities</h4>
        <ul>
          {otherCommunities.map((c) => (
            <li key={c.id} style={rowStyle}>
              <span style={{ flex: 1, cursor: "pointer" }} onClick={() => setSelectedCommunityId(c.id)}>
                {c.name}
                {(recScore[c.id] ?? 0) > 0 && <small style={{ opacity: 0.7 }}> (top match)</small>}
              </span>
              <button
                type="button"
                className="heart-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  joinCommunity(c.id);
                }}
              >
                ❤️
              </button>
            </li>
          ))}
        </ul>

        <div className="create-community">
          <input
            type="text"
            placeholder="New community name..."
            value={communityNameInput}
            onChange={(e) => setCommunityNameInput(e.target.value)}
          />
          <button type="button" className="join-btn" onClick={handleCreateCommunity}>
            + Create Community
          </button>
        </div>
      </aside>

      <main className="feed">
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search posts or communities..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="composer-wrapper">
          {!isComposing ? (
            <button
              type="button"
              className="post-btn full-width"
              onClick={() => {
                if (myCommunities.length === 0) return alert("Join a community first.");
                setIsComposing(true);
              }}
            >
              + New Post
            </button>
          ) : (
            <div className="composer">
              <label>
                Posting to:
                <select
                  value={composeCommunityId ?? selectedCommunityId ?? (myCommunities[0]?.id ?? "")}
                  onChange={(e) => setComposeCommunityId(Number(e.target.value))}
                >
                  {myCommunities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <input
                className="composer-title-input"
                type="text"
                placeholder="Add a short title..."
                value={newPostTitle}
                onChange={(e) => setNewPostTitle(e.target.value)}
              />

              <textarea
                placeholder="Share your thoughts..."
                value={newPostBody}
                onChange={(e) => setNewPostBody(e.target.value)}
              />

              <div className="composer-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setIsComposing(false);
                    setNewPostTitle("");
                    setNewPostBody("");
                    setComposeCommunityId(null);
                  }}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="btn-primary"
                  disabled={!newPostTitle.trim() || !newPostBody.trim()}
                  onClick={handleCreatePost}
                >
                  Post
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="feed-toggle">
          <button
            type="button"
            className={`toggle-btn ${feedFilter === "my" ? "active" : ""}`}
            onClick={() => setFeedFilter("my")}
          >
            My communities
          </button>
          <button
            type="button"
            className={`toggle-btn ${feedFilter === "all" ? "active" : ""}`}
            onClick={() => {
              setFeedFilter("all");
              setSelectedCommunityId(null);
            }}
          >
            All posts
          </button>
        </div>

        <div className="feed-content">
          {filteredPosts.length === 0 ? (
            <p className="empty-feed-msg">No posts yet — create one!</p>
          ) : (
            filteredPosts.map((post) => {
              const communityName = communities.find((c) => c.id === post.communityId)?.name ?? "Unknown";

              const isOpen = openDiscussion.has(post.id);
              const loadedComments = commentsByPost[post.id] ?? [];
              const tree = buildCommentTree(loadedComments);

              const count = typeof post.commentsCount === "number" ? post.commentsCount : loadedComments.length;

              return (
                <article key={post.id} className="post-card">
                  <div className="post-meta">
                    <span className="post-community">{communityName}</span>
                    <span className="post-author">Posted by {post.author}</span>
                    <span className="post-time">{safeFormatTime(post.createdAt)}</span>
                  </div>

                  <h3 className="post-title">{post.title}</h3>
                  <p className="post-body">{post.body}</p>

                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <button type="button" className="btn-secondary" onClick={() => toggleDiscussion(post.id)}>
                      {isOpen ? "Hide" : "Show"} Discussion ({count})
                    </button>

                    <button
                      type="button"
                      className="apply-btn"
                      onClick={() => {
                        setApplyingPost(post);
                        setApplyText("");
                        setApplyResult("");
                      }}
                    >
                      Apply Me
                    </button>
                  </div>

                  {isOpen && (
                    <div style={{ marginTop: 12, borderTop: "1px solid #ddd", paddingTop: 12 }}>
                      <h4 style={{ margin: "0 0 8px 0" }}>Discussion</h4>

                      <textarea
                        placeholder="Write a comment..."
                        value={commentDraftByPost[post.id] ?? ""}
                        onChange={(e) => setCommentDraftByPost((prev) => ({ ...prev, [post.id]: e.target.value }))}
                      />
                      <div style={{ marginTop: 6 }}>
                        <button type="button" className="btn-primary" onClick={() => addComment(post.id, commentDraftByPost[post.id] ?? "", null)}>
                          Comment
                        </button>
                      </div>

                      <div style={{ marginTop: 12 }}>
                        {tree.length === 0 ? (
                          <p style={{ opacity: 0.7 }}>No comments yet.</p>
                        ) : (
                          renderCommentNodes(post.id, tree)
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>

        {applyingPost && (
          <div className="apply-modal">
            <div className="apply-modal-content">
              <h3>Apply: {applyingPost.title}</h3>
              <p className="apply-post-body">{applyingPost.body}</p>

              <textarea
                placeholder="Describe your situation..."
                value={applyText}
                onChange={(e) => setApplyText(e.target.value)}
              />

              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setApplyResult(
                    `Based on "${applyingPost.title}", here's how it applies to your situation:\n\n${applyText}`
                  );
                }}
              >
                Generate
              </button>

              {applyResult && (
                <div className="apply-result">
                  <h4>Your Personalized Version</h4>
                  <p>{applyResult}</p>
                </div>
              )}

              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setApplyingPost(null);
                  setApplyText("");
                  setApplyResult("");
                }}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dash;