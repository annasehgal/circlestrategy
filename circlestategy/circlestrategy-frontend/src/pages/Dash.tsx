// refernce: https://stackoverflow.com/questions/43230765/typescript-react-access-component-property-types
// we had a bit trouble here due to openai so we had to use a bit help to refactor our code to make it working with help of online ai tool but 
// the logic is by ourselved
import { useEffect, useMemo, useRef, useState } from "react";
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
  aiSummary?: string | null;
  category?: "feed" | "events" | "partners";
  link?: string | null;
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
// type Tab = "feed" | "events" | "partners";
type Tab = "feed" | "events" | "partners" | "places";
type Citation = { title: string; url: string };
type ChatMsg = { role: "user" | "assistant"; content: string };
const CHAT_GREETING = "Ask me anything about this post (or tell me your situation).";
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

const clip = (s: string, n: number) => {
  const t = (s || "").trim();
  if (t.length <= n) return t;
  return t.slice(0, n - 1).trimEnd() + "…";
};

const Dash = () => {
  const [me, setMe] = useState<Me | null>(null);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [recommended, setRecommended] = useState<Community[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<Tab>("feed");

  const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("my");

  const [isComposing, setIsComposing] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState("");
  const [newPostBody, setNewPostBody] = useState("");
  const [composeCommunityId, setComposeCommunityId] = useState<number | null>(null);

  const [communityNameInput, setCommunityNameInput] = useState("");

  const [summaryLoadingByPost, setSummaryLoadingByPost] = useState<Record<number, boolean>>({});

  const [openDiscussion, setOpenDiscussion] = useState<Set<number>>(new Set());
  const [commentsByPost, setCommentsByPost] = useState<Record<number, Comment[]>>({});
  const [commentDraftByPost, setCommentDraftByPost] = useState<Record<number, string>>({});
  const [replyDraftByComment, setReplyDraftByComment] = useState<Record<number, string>>({});
  const [replyingToComment, setReplyingToComment] = useState<Record<number, boolean>>({});
  const [applyingPost, setApplyingPost] = useState<Post | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatCooldownUntil, setChatCooldownUntil] = useState<number>(0);
  const [now, setNow] = useState(Date.now());
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const [partnersPrompt, setPartnersPrompt] = useState("");
  const [partnersResult, setPartnersResult] = useState("");
  const [partnersLoading, setPartnersLoading] = useState(false);
  const [eventsSearch, setEventsSearch] = useState("");
  const [isEventComposing, setIsEventComposing] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [eventBody, setEventBody] = useState("");
  const [eventLink, setEventLink] = useState("");
  const [eventCommunityId, setEventCommunityId] = useState<number | null>(null);
  const [placesPrompt, setPlacesPrompt] = useState("");
  const [placesResult, setPlacesResult] = useState("");
  const [placesCitations, setPlacesCitations] = useState<Citation[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);

  const cooldownRemaining = Math.max(0, Math.ceil((chatCooldownUntil - now) / 1000));

  useEffect(() => {
    if (!applyingPost) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [applyingPost]);

  useEffect(() => {
    if (applyingPost) chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, applyingPost]);

  const canDeletePost = (post: Post) => {
    if (!me) return false;
    return me.is_staff || post.author === me.username;
  };

  const deletePost = async (id: number) => {
  try {
    await api.delete(`/posts/${id}/`);
    await refreshPosts();
  } catch {
    alert("Could not delete post.");
  }
};

  const refreshMe = async () => {
    const res = await api.get("/auth/user/");
    setMe({ username: res.data.username, is_staff: !!res.data.is_staff });
  };
  const runPlaces = async () => {
  if (placesLoading) return;
  setPlacesLoading(true);
  try {
    const res = await api.post<{
      result: string;
      citations?: Citation[];
      degraded?: boolean;
      retryAfter?: number;
    }>("/ai/places/", { prompt: clip(placesPrompt, 2000) });

    setPlacesResult(res.data.result ?? "");
    setPlacesCitations(res.data.citations ?? []);
  } catch (e) {
    console.error(e);
    setPlacesResult(`Error: ${errText(e)}`);
    setPlacesCitations([]);
  } finally {
    setPlacesLoading(false);
  }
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

  const summarizeOne = async (postId: number) => {
    setSummaryLoadingByPost((p) => ({ ...p, [postId]: true }));
    try {
      const res = await api.post<{ id: number; summary: string; cached: boolean; degraded?: boolean }>(
        "/ai/summarize/",
        { postId }
      );
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, aiSummary: res.data.summary } : p)));
    } catch (e) {
      console.error(e);
      alert(`Could not summarize. ${errText(e)}`);
    } finally {
      setSummaryLoadingByPost((p) => ({ ...p, [postId]: false }));
    }
  };

  useEffect(() => {
    void loadAll();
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
      .sort((a, b) => (recScore[b.id] ?? 0) - (recScore[a.id] ?? 0) || a.name.localeCompare(b.name));
  }, [filteredCommunities, recScore]);

  const canSeeCommunity = (communityId: number) => {
    if (me?.is_staff) return true;
    return communities.find((c) => c.id === communityId)?.joined ?? false;
  };

  const filteredPosts = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return posts.filter((post) => {
      const cat = post.category ?? "feed";
      if (cat !== "feed") return false;
      if (!canSeeCommunity(post.communityId)) return false;

      const matchesSearch =
        !term ||
        post.title.toLowerCase().includes(term) ||
        post.body.toLowerCase().includes(term) ||
        post.author.toLowerCase().includes(term);

      const matchesSelected = selectedCommunityId === null || post.communityId === selectedCommunityId;
      const matchesFeed = feedFilter === "all" ? true : true;

      return matchesSearch && matchesSelected && matchesFeed;
    });
  }, [posts, selectedCommunityId, searchTerm, feedFilter, communities, me]);

  const eventPosts = useMemo(() => {
    const term = eventsSearch.toLowerCase().trim();
    return posts.filter((post) => {
      const cat = post.category ?? "feed";
      if (cat !== "events") return false;
      if (!canSeeCommunity(post.communityId)) return false;

      if (!term) return true;
      return (
        post.title.toLowerCase().includes(term) ||
        post.body.toLowerCase().includes(term) ||
        (post.link ?? "").toLowerCase().includes(term) ||
        post.author.toLowerCase().includes(term)
      );
    });
  }, [posts, eventsSearch, communities, me]);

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
        category: "feed",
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

  const handleCreateEvent = async () => {
    if (!eventTitle.trim() || !eventBody.trim()) return;

    const targetCommunityId = eventCommunityId ?? selectedCommunityId ?? (myCommunities[0]?.id ?? null);
    if (!targetCommunityId) {
      alert("Join a community first.");
      return;
    }

    try {
      await api.post("/posts/", {
        community: targetCommunityId,
        title: eventTitle.trim(),
        body: eventBody.trim(),
        category: "events",
        link: eventLink.trim(),
      });

      setEventTitle("");
      setEventBody("");
      setEventLink("");
      setIsEventComposing(false);
      setEventCommunityId(null);

      await refreshPosts();
    } catch (e) {
      console.error(e);
      alert(`Could not create event. ${errText(e)}`);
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
            <button className="delete-btn" onClick={() => removeComment(postId, c.id)}>
              🗑
            </button>
          )}
        </div>

        <div style={{ marginTop: 4 }}>{c.body}</div>

        <div style={{ marginTop: 6 }}>
          <button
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
              <button
                className="btn-primary"
                onClick={() => addComment(postId, replyDraftByComment[c.id] ?? "", c.id)}
              >
                Reply
              </button>
              <button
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

  const chatPayloadMessages = (msgs: ChatMsg[]) => {
    const filtered = msgs.filter(
      (m, i) => !(i === 0 && m.role === "assistant" && m.content.trim() === CHAT_GREETING)
    );
    return filtered.slice(-12);
  };

  const sendChat = async () => {
    if (!applyingPost) return;
    if (chatLoading) return;

    const msg = clip(chatInput, 2000);
    if (!msg) return;

    if (Date.now() < chatCooldownUntil) {
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Cooldown active — try again in ${cooldownRemaining}s.` },
      ]);
      return;
    }

    const next: ChatMsg[] = [...chatMessages, { role: "user", content: msg }];
    setChatMessages(next);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await api.post<{
        reply?: string;
        result?: string;
        degraded?: boolean;
        retryAfter?: number;
        retry_after?: number;
      }>("/ai/chat/", { postId: applyingPost.id, messages: chatPayloadMessages(next) });

      const degraded = !!res.data.degraded;
      const retryAfter =
        (typeof res.data.retryAfter === "number" ? res.data.retryAfter : undefined) ??
        (typeof res.data.retry_after === "number" ? res.data.retry_after : undefined) ??
        0;

      const reply =
        String(res.data.reply ?? res.data.result ?? "").trim() ||
        (degraded ? "OpenAI rate limit hit — try again in a moment." : "(no reply)");

      setChatMessages((prev) => [...prev, { role: "assistant", content: reply }]);

      if (degraded) {
        const ra = retryAfter > 0 ? retryAfter : 8;
        setChatCooldownUntil(Date.now() + ra * 1000);
      }
    } catch (e) {
      console.error(e);

      if (axios.isAxiosError(e) && e.response?.status === 429) {
        setChatMessages((prev) => [
          ...prev,
          { role: "assistant", content: "OpenAI rate limit hit — try again in a moment." },
        ]);
        setChatCooldownUntil(Date.now() + 8 * 1000);
      } else {
        setChatMessages((prev) => [
          ...prev,
          { role: "assistant", content: `Chat error: ${errText(e)}` },
        ]);
      }
    } finally {
      setChatLoading(false);
    }
  };

  const runPartners = async () => {
    if (partnersLoading) return;
    setPartnersLoading(true);
    try {
      const res = await api.post<{ result: string; degraded?: boolean }>(
        "/ai/partners/",
        { prompt: clip(partnersPrompt, 2000) }
      );
      setPartnersResult(res.data.result ?? "");
    } catch (e) {
      console.error(e);
      setPartnersResult(`Error: ${errText(e)}`);
    } finally {
      setPartnersLoading(false);
    }
  };

  if (loading) return <div className="container mt-4">Loading dashboard...</div>;

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0 }}>My Communities</h3>
        </div>

        <ul>
          {myCommunities.length === 0 ? (
            <li style={{ opacity: 0.7 }}>No joined communities yet.</li>
          ) : (
            myCommunities.map((c) => (
              <li key={c.id} className={selectedCommunityId === c.id ? "active-community" : ""}>
                <span onClick={() => setSelectedCommunityId(c.id)}>{c.name}</span>
                <button className="leave-btn" onClick={() => joinOrLeaveCommunity(c.id)}>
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
            {recommended
              .filter((c) => !c.joined)
              .slice(0, 6)
              .map((c) => (
                <li key={c.id}>
                  <span onClick={() => setSelectedCommunityId(c.id)}>
                    {c.name}{" "}
                    <small style={{ opacity: 0.7 }}>
                      (score {typeof c.score === "number" ? c.score.toFixed(2) : "—"})
                    </small>
                  </span>
                  <button
                    className={c.joined ? "leave-btn" : "heart-btn"}
                    onClick={() => joinOrLeaveCommunity(c.id)}
                  >
                    {c.joined ? "❌" : "❤️"}
                  </button>
                </li>
              ))}
            </ul>
        )}

        <h4 className="sidebar-subheading">Discover Communities</h4>
        <ul>
          {otherCommunities.map((c) => (
            <li key={c.id}>
              <span onClick={() => setSelectedCommunityId(c.id)}>
                {c.name}
                {(recScore[c.id] ?? 0) > 0 && <small style={{ opacity: 0.7 }}> (top match)</small>}
              </span>
              <button className="heart-btn" onClick={() => joinOrLeaveCommunity(c.id)}>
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
          <button className="join-btn" onClick={handleCreateCommunity}>
            + Create Community
          </button>
        </div>
      </aside>

      <main className="feed">
        <div className="feed-toggle" style={{ marginBottom: 10 }}>
          <button
            className={`toggle-btn ${activeTab === "feed" ? "active" : ""}`}
            onClick={() => setActiveTab("feed")}
          >
            Feed
          </button>
          <button
            className={`toggle-btn ${activeTab === "events" ? "active" : ""}`}
            onClick={() => setActiveTab("events")}
          >
            Local Events
          </button>
          <button
            // className={`toggle-btn ${activeTab === "partners" ? "active" : ""}`}
            onClick={() => setActiveTab("partners")}
          >
            Network Suggestions
          </button>
          <button className={`toggle-btn ${activeTab === "places" ? "active" : ""}`} onClick={() => setActiveTab("places")}>
            Nearby Spots
          </button>
        </div>

        {activeTab === "feed" && (
          <>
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
                className={`toggle-btn ${feedFilter === "my" ? "active" : ""}`}
                onClick={() => setFeedFilter("my")}
              >
                Community posts
              </button>
              <button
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

                        {canDeletePost(post) && (
                          <button
                            className="delete-btn"
                            onClick={() => deletePost(post.id)}
                          >
                            🗑 Delete
                          </button>
                        )}
                      </div>

                      <h3 className="post-title">{post.title}</h3>
                      <p className="post-body">{post.body}</p>

                      <div style={{ marginTop: 10 }}>
                        {post.aiSummary ? (
                          <div style={{ padding: 10, border: "1px solid #ddd", borderRadius: 8 }}>
                            <strong>AI Summary</strong>
                            <div style={{ marginTop: 6, whiteSpace: "pre-wrap" }}>{post.aiSummary}</div>
                          </div>
                        ) : (
                          <button
                            className="btn-secondary"
                            disabled={!!summaryLoadingByPost[post.id]}
                            onClick={() => summarizeOne(post.id)}
                          >
                            {summaryLoadingByPost[post.id] ? "Summarizing..." : "AI Summary"}
                          </button>
                        )}
                      </div>

                      <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 10 }}>
                        <button className="btn-secondary" onClick={() => toggleDiscussion(post.id)}>
                          {isOpen ? "Hide" : "Show"} Discussion ({count})
                        </button>

                        <button
                          className="apply-btn"
                          onClick={() => {
                            setApplyingPost(post);
                            setChatMessages([{ role: "assistant", content: CHAT_GREETING }]);
                            setChatInput("");
                            setChatLoading(false);
                            setChatCooldownUntil(0);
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
                            onChange={(e) =>
                              setCommentDraftByPost((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                          />
                          <div style={{ marginTop: 6 }}>
                            <button
                              className="btn-primary"
                              onClick={() => addComment(post.id, commentDraftByPost[post.id] ?? "", null)}
                            >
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
          </>
        )}

        {activeTab === "events" && (
          <>
            <div className="search-bar">
              <input
                type="text"
                placeholder="Search events..."
                value={eventsSearch}
                onChange={(e) => setEventsSearch(e.target.value)}
              />
            </div>

            <div className="composer-wrapper">
              {!isEventComposing ? (
                <button
                  className="post-btn full-width"
                  onClick={() => {
                    if (myCommunities.length === 0) return alert("Join a community first.");
                    setIsEventComposing(true);
                  }}
                >
                  + New Event
                </button>
              ) : (
                <div className="composer">
                  <label>
                    Posting to:
                    <select
                      value={eventCommunityId ?? selectedCommunityId ?? (myCommunities[0]?.id ?? "")}
                      onChange={(e) => setEventCommunityId(Number(e.target.value))}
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
                    placeholder="Event title..."
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                  />

                  <textarea
                    placeholder="Event details..."
                    value={eventBody}
                    onChange={(e) => setEventBody(e.target.value)}
                  />

                  <input
                    type="text"
                    placeholder="Link (Eventbrite/Luma/etc) optional..."
                    value={eventLink}
                    onChange={(e) => setEventLink(e.target.value)}
                  />

                  <div className="composer-actions">
                    <button
                      className="btn-secondary"
                      onClick={() => {
                        setIsEventComposing(false);
                        setEventTitle("");
                        setEventBody("");
                        setEventLink("");
                        setEventCommunityId(null);
                      }}
                    >
                      Cancel
                    </button>

                    <button
                      className="btn-primary"
                      disabled={!eventTitle.trim() || !eventBody.trim()}
                      onClick={handleCreateEvent}
                    >
                      Post Event
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="feed-content">
              {eventPosts.length === 0 ? (
                <p className="empty-feed-msg">No events yet — post one!</p>
              ) : (
                eventPosts.map((post) => {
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

                      {post.link && (
                        <div style={{ marginTop: 8 }}>
                          <a href={post.link} target="_blank" rel="noreferrer">
                            {post.link}
                          </a>
                        </div>
                      )}

                      <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 10 }}>
                        <button className="btn-secondary" onClick={() => toggleDiscussion(post.id)}>
                          {isOpen ? "Hide" : "Show"} Discussion ({count})
                        </button>
                      </div>

                      {isOpen && (
                        <div style={{ marginTop: 12, borderTop: "1px solid #ddd", paddingTop: 12 }}>
                          <h4 style={{ margin: "0 0 8px 0" }}>Discussion</h4>

                          <textarea
                            placeholder="Write a comment..."
                            value={commentDraftByPost[post.id] ?? ""}
                            onChange={(e) =>
                              setCommentDraftByPost((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                          />
                          <div style={{ marginTop: 6 }}>
                            <button
                              className="btn-primary"
                              onClick={() => addComment(post.id, commentDraftByPost[post.id] ?? "", null)}
                            >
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
          </>
        )}

        {activeTab === "partners" && (
          <div style={{ padding: 10, border: "1px solid #ddd", borderRadius: 10 }}>
            <h3 style={{ marginTop: 0 }}>Find Network</h3>
            <textarea
              placeholder='Tell it what you want (e.g., "find study buddy for algorithms", "hackathon teammates for React + Django")'
              value={partnersPrompt}
              onChange={(e) => setPartnersPrompt(e.target.value)}
            />
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button className="btn-primary" disabled={partnersLoading} onClick={runPartners}>
                {partnersLoading ? "Generating..." : "Generate"}
              </button>
            </div>
            {partnersResult && <div style={{ marginTop: 10, whiteSpace: "pre-wrap" }}>{partnersResult}</div>}
          </div>
        )}
        
        {activeTab === "places" && (<div style={{ padding: 10, border: "1px solid #ddd", borderRadius: 10 }}>
          <h3 style={{ marginTop: 0 }}>Nearby Spots</h3>
          <textarea placeholder='Try: "coffee shop near CSU Chico" or "quiet study cafe near campus"'
          value={placesPrompt}
          onChange={(e) => setPlacesPrompt(e.target.value)} />
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <button className="btn-primary" disabled={placesLoading} onClick={runPlaces}>
            {placesLoading ? "Searching..." : "Find places"}
          </button>
          <button
            className="btn-secondary"
            disabled={placesLoading && !placesResult}
            onClick={() => {
            setPlacesPrompt("");
            setPlacesResult("");
            setPlacesCitations([]);
            }}
          >
          Clear
          </button>
        </div>

    {placesResult && (
      <div style={{ marginTop: 10, whiteSpace: "pre-wrap" }}>
        {placesResult}
      </div>
    )}

    {placesCitations.length > 0 && (
      <div style={{ marginTop: 10 }}>
        <strong>Links</strong>
        <ul style={{ marginTop: 6 }}>
          {placesCitations.map((c, i) => (
            <li key={i}>
              <a href={c.url} target="_blank" rel="noreferrer">
                {c.title?.trim() ? c.title : c.url}
              </a>
            </li>
          ))}
        </ul>
      </div>
    )}
  </div>
)}


        {applyingPost && (
          <div className="apply-modal">
            <div className="apply-modal-content">
              <h3>Apply (Chat): {applyingPost.title}</h3>
              <p className="apply-post-body">{applyingPost.body}</p>

              <div
                style={{
                  border: "1px solid #ddd",
                  borderRadius: 8,
                  padding: 10,
                  maxHeight: 260,
                  overflow: "auto",
                  marginBottom: 10,
                }}
              >
                {chatMessages.map((m, idx) => (
                  <div key={idx} style={{ marginBottom: 10, whiteSpace: "pre-wrap" }}>
                    <strong>{m.role === "user" ? "You" : "AI"}:</strong> {m.content}
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              {cooldownRemaining > 0 && (
                <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 6 }}>
                  Cooldown: {cooldownRemaining}s
                </div>
              )}

              <textarea
                placeholder="Type your message... (Enter = send, Shift+Enter = newline)"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendChat();
                  }
                }}
              />

              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button
                  className="btn-primary"
                  disabled={chatLoading || !chatInput.trim() || cooldownRemaining > 0}
                  onClick={sendChat}
                >
                  {chatLoading ? "Sending..." : cooldownRemaining > 0 ? "Cooldown..." : "Send"}
                </button>

                <button
                  className="btn-secondary"
                  onClick={() => {
                    setApplyingPost(null);
                    setChatMessages([]);
                    setChatInput("");
                    setChatLoading(false);
                    setChatCooldownUntil(0);
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dash;