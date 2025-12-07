import { useState, useMemo } from "react";
import "../Dash.css";

type Community = {
  id: number;
  name: string;
  joined: boolean;
};

type Post = {
  id: number;
  communityId: number;
  author: string;
  title: string;
  body: string;
  createdAt: string;
};

type FeedFilter = "my" | "all";

const Dash = () => {
  // Communities
  const [communities, setCommunities] = useState<Community[]>([
    { id: 1, name: "Business Strategy", joined: true },
    { id: 2, name: "Investing", joined: true },
    { id: 3, name: "Local Meetups", joined: false },
    { id: 4, name: "Photography", joined: false },
  ]);

  // Posts
  const [posts, setPosts] = useState<Post[]>([
    {
      id: 1,
      communityId: 1,
      author: "Alex",
      title: "Best business strategy books?",
      body: "What are your favorite books on business strategy?",
      createdAt: "Today",
    },
    {
      id: 2,
      communityId: 2,
      author: "Jordan",
      title: "Beginner investing strategy?",
      body: "Does anyone have a beginner-friendly investing strategy?",
      createdAt: "Yesterday",
    },
  ]);

  // UI state
  const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState("");
  const [newPostBody, setNewPostBody] = useState("");
  const [composeCommunityId, setComposeCommunityId] = useState<number | null>(null);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("my");
  const [applyingPost, setApplyingPost] = useState<Post | null>(null);
  const [applyText, setApplyText] = useState("");
  const [applyResult, setApplyResult] = useState("");


  // Create community
  const [communityNameInput, setCommunityNameInput] = useState("");

  const handleCreateCommunity = () => {
    const name = communityNameInput.trim();
    if (!name) return;

    const newCommunity: Community = {
      id: Date.now(),
      name,
      joined: true,
    };

    setCommunities([...communities, newCommunity]);
    setCommunityNameInput("");
  };

  // Join / Leave community
  const toggleJoinCommunity = (id: number) => {
    setCommunities(prev =>
      prev.map(c =>
        c.id === id ? { ...c, joined: !c.joined } : c
      )
    );
  };

  // Search communities
  const filteredCommunities = useMemo(() => {
    const term = searchTerm.toLowerCase();
    if (!term) return communities;
    return communities.filter((c) => c.name.toLowerCase().includes(term));
  }, [communities, searchTerm]);

  const myCommunities = filteredCommunities.filter((c) => c.joined);
  const otherCommunities = filteredCommunities.filter((c) => !c.joined);

  // Filter posts
  const filteredPosts = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return posts.filter((post) => {
      const matchesTitle = post.title.toLowerCase().includes(term);
      const matchesBody = post.body.toLowerCase().includes(term);
      const matchesAuthor = post.author.toLowerCase().includes(term);

      const matchesSearch = !term || matchesTitle || matchesBody || matchesAuthor;

      // OPTION A BEHAVIOR:
      // If a community is selected → show ONLY that community’s posts
      const matchesSelectedCommunity =
        selectedCommunityId === null || post.communityId === selectedCommunityId;

      // "my communities" filter
      const isInMyCommunities =
        communities.find(c => c.id === post.communityId)?.joined ?? false;

      const matchesFilter =
        feedFilter === "all" || isInMyCommunities;

      return matchesSearch && matchesSelectedCommunity && matchesFilter;
    });
  }, [posts, selectedCommunityId, searchTerm, feedFilter, communities]);

  // Create post
  const handleCreatePost = () => {
    if (!newPostTitle.trim() || !newPostBody.trim()) return;

    const targetCommunityId =
      composeCommunityId ??
      selectedCommunityId ??
      (communities[0]?.id ?? null);

    if (!targetCommunityId) return;

    const newPost: Post = {
      id: Date.now(),
      communityId: targetCommunityId,
      author: "You",
      title: newPostTitle.trim(),
      body: newPostBody.trim(),
      createdAt: "Just now",
    };

    setPosts([newPost, ...posts]);
    setNewPostTitle("");
    setNewPostBody("");
    setIsComposing(false);
    setComposeCommunityId(null);
  };

  return (
    <div className="dashboard-container">
      {/* LEFT SIDEBAR */}
      <aside className="sidebar">
        <h3>My Communities</h3>
        <ul>
          {myCommunities.map((c) => (
            <li key={c.id} className={selectedCommunityId === c.id ? "active-community" : ""}>
              <span onClick={() => setSelectedCommunityId(c.id)}>{c.name}</span>

              {/* Unjoin button */}
              <button className="leave-btn" onClick={() => toggleJoinCommunity(c.id)}>
                ❌
              </button>
            </li>
          ))}
        </ul>

        <h4 className="sidebar-subheading">Discover Communities</h4>
        <ul>
          {otherCommunities.map((c) => (
            <li key={c.id}>
              <span onClick={() => setSelectedCommunityId(c.id)}>{c.name}</span>

              {/* Join button */}
              <button
                className="heart-btn"
                onClick={() =>
                  setCommunities(prev =>
                    prev.map(comm =>
                      comm.id === c.id ? { ...comm, joined: true } : comm
                    )
                  )
                }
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
          <button className="join-btn" onClick={handleCreateCommunity}>
            + Create Community
          </button>
        </div>
      </aside>

      {/* MAIN FEED */}
      <main className="feed">
        {/* Search */}
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search posts or communities..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Composer */}
        <div className="composer-wrapper">
          {!isComposing ? (
            <button className="post-btn full-width" onClick={() => setIsComposing(true)}>
              + New Post
            </button>
          ) : (
            <div className="composer">
              <label>
                Posting to:
                <select
                  value={
                    composeCommunityId ??
                    selectedCommunityId ??
                    (communities[0]?.id ?? "")
                  }
                  onChange={(e) => setComposeCommunityId(Number(e.target.value))}
                >
                  {communities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.joined ? "(joined)" : "(not joined)"}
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

        {/* Toggle */}
        <div className="feed-toggle">
          <button
            className={`toggle-btn ${feedFilter === "my" ? "active" : ""}`}
            onClick={() => setFeedFilter("my")}
          >
            My communities
          </button>

          <button
            className={`toggle-btn ${feedFilter === "all" ? "active" : ""}`}
            onClick={() => {
              setFeedFilter("all");
              setSelectedCommunityId(null); // RESET sidebar highlight
            }}
          >
            All posts
          </button>
        </div>

        {/* POSTS */}
        <div className="feed-content">
          {filteredPosts.length === 0 ? (
            <p className="empty-feed-msg">No posts yet — be the first!</p>
          ) : (
            filteredPosts.map((post) => {
              const communityName =
                communities.find((c) => c.id === post.communityId)?.name ??
                "Unknown";

              return (
                <article key={post.id} className="post-card">
                  <div className="post-meta">
                    <span className="post-community">{communityName}</span>
                    <span className="post-author">Posted by {post.author}</span>
                    <span className="post-time">{post.createdAt}</span>
                  </div>

                  <h3 className="post-title">{post.title}</h3>
                  <p className="post-body">{post.body}</p>

                  <button
                    className="apply-btn"
                    onClick={() => {
                      setApplyingPost(post);
                      setApplyText("");
                      setApplyResult("");
                    }}
                  >
                    Apply Me
                  </button>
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
