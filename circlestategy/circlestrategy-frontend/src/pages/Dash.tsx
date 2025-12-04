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
  // some starter communities
  const [communities, setCommunities] = useState<Community[]>([
    { id: 1, name: "Business Strategy", joined: true },
    { id: 2, name: "Investing", joined: true },
    { id: 3, name: "Local Meetups", joined: false },
    { id: 4, name: "Photography", joined: false },
  ]);

  // some starter posts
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

  const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState("");
  const [newPostBody, setNewPostBody] = useState("");
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("my");
  const [composeCommunityId, setComposeCommunityId] = useState<number | null>(null);
  const [communityNameInput, setCommunityNameInput] = useState("");
  const handleCreateCommunity = () => {
  const name = communityNameInput.trim();
  if (!name) return;

  const newCommunity: Community = {
    id: communities.length + 1,
    name,
    joined: true, // new community should be joined automatically
  };

  // update the communities list
  setCommunities([...communities, newCommunity]);

  // reset input
  setCommunityNameInput("");
};
  const toggleJoinCommunity = (id: number) => {
    setCommunities(prev =>
      prev.map(c =>
        c.id === id ? { ...c, joined: !c.joined } : c
      )
    );
  };
  const [applyingPost, setApplyingPost] = useState<Post | null>(null);
  const [applyText, setApplyText] = useState("");
  const [applyResult, setApplyResult] = useState("");



  // filter communities by search
  const filteredCommunities = useMemo(() => {
    const term = searchTerm.toLowerCase();
    if (!term) return communities;
    return communities.filter((c) =>
      c.name.toLowerCase().includes(term)
    );
  }, [communities, searchTerm]);

  const myCommunities = filteredCommunities.filter((c) => c.joined);
  const otherCommunities = filteredCommunities.filter((c) => !c.joined);

  // filter posts by search + selected community + filter
  const filteredPosts = useMemo(() => {
    const term = searchTerm.toLowerCase();

    // only joined communities count as "my communities"
    const myCommunityIds = new Set(
      communities.filter((c) => c.joined).map((c) => c.id)
    );

    return posts.filter((post) => {
      const matchesCommunitySelection =
        selectedCommunityId === null ||
        post.communityId === selectedCommunityId;

      const matchesSearch =
        !term ||
        post.body.toLowerCase().includes(term) ||
        post.author.toLowerCase().includes(term) ||
        post.title.toLowerCase().includes(term);

      const matchesFilter =
        feedFilter === "all" || myCommunityIds.has(post.communityId);

      return matchesCommunitySelection && matchesSearch && matchesFilter;
    });
  }, [posts, selectedCommunityId, searchTerm, feedFilter, communities]);

  const handleCreatePost = () => {
    if (!newPostTitle.trim() || !newPostBody.trim()) return;

    const targetCommunityId =
      composeCommunityId ??
      selectedCommunityId ??
      (communities[0]?.id ?? null);

    if (!targetCommunityId) return; // nothing to post to

    const newPost: Post = {
      id: posts.length + 1,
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
        {myCommunities.length === 0 ? (
          <p className="empty-sidebar-msg">
            You haven't joined any communities yet.
          </p>
        ) : (
          <ul>
            {myCommunities.map((community) => (
              <li
                key={community.id}
                className={
                  community.id === selectedCommunityId ? "active-community" : ""
                }
              >
                {/* Clicking the name selects the community */}
                <span onClick={() => setSelectedCommunityId(community.id)}>
                  {community.name}
                </span>

                {/* ⭐ ADD THIS — Leave community */}
                <button
                  className="leave-btn"
                  onClick={() => toggleJoinCommunity(community.id)}
                >
                  ❌
                </button>
              </li>
            ))}
          </ul>

        )}

        <h4 className="sidebar-subheading">Discover Communities</h4>
        {otherCommunities.length === 0 ? (
          <p className="empty-sidebar-msg">
            No more communities to discover yet.
          </p>
        ) : (
          <ul>
            {otherCommunities.map((community) => (
              <li key={community.id}>
                <span
                  className="community-name"
                  onClick={() => setSelectedCommunityId(community.id)}
                >
                  {community.name}
                </span>

                <button
                  className="heart-btn"
                  onClick={() => {
                    const updated = communities.map((c) =>
                      c.id === community.id ? { ...c, joined: true } : c
                    );
                    setCommunities(updated);
                  }}
                >
                  ❤️
                </button>
              </li>
            ))}

          </ul>
        )}

        <div className="create-community">
          <input
            type="text"
            placeholder="New community name..."
            value={communityNameInput}
            onChange={(e) => setCommunityNameInput(e.target.value)}
          />
          
          <button
            className="join-btn"
            type="button"
            onClick={handleCreateCommunity}
          >
            + Create Community
          </button>
        </div>
      </aside>

      {/* MAIN FEED */}
      <main className="feed">
        {/* Top Search Bar */}
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search posts or communities..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* New Post Button + Composer */}
        <div className="composer-wrapper">
          {!isComposing ? (
            <button
              className="post-btn full-width"
              type="button"
              onClick={() => setIsComposing(true)}
            >
              + New Post
            </button>
          ) : (
            <div className="composer">
              <div className="composer-meta">
                <label>
                  Posting to:
                  <select
                    value={
                      composeCommunityId ??
                      selectedCommunityId ??
                      (communities[0]?.id ?? "")
                    }
                    onChange={(e) =>
                      setComposeCommunityId(Number(e.target.value))
                    }
                  >
                    {communities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.joined ? "(joined)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <input
                className="composer-title-input"
                type="text"
                placeholder="Add a short title..."
                value={newPostTitle}
                onChange={(e) => setNewPostTitle(e.target.value)}
              />

              <textarea
                placeholder="Share your thoughts or ask a question..."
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
                  onClick={handleCreatePost}
                  disabled={
                    !newPostTitle.trim() || !newPostBody.trim()
                  }
                >
                  Post
                </button>
              </div>
            </div>
          )}
        </div>

        {/* My communities / All posts toggle */}
        <div className="feed-toggle">
          <button
            type="button"
            className={`toggle-btn ${
              feedFilter === "my" ? "active" : ""
            }`}
            onClick={() => setFeedFilter("my")}
          >
            My communities
          </button>
          <button
            type="button"
            className={`toggle-btn ${
              feedFilter === "all" ? "active" : ""
            }`}
            onClick={() => setFeedFilter("all")}
          >
            All posts
          </button>
        </div>

        {/* Feed Section */}
        <div className="feed-content">
          {filteredPosts.length === 0 ? (
            <p className="empty-feed-msg">
              No posts yet — be the first to share something!
            </p>
          ) : (
            filteredPosts.map((post) => {
              const communityName =
                communities.find(
                  (c) => c.id === post.communityId
                )?.name ?? "Unknown";
              return (
                <article key={post.id} className="post-card">
                  <div className="post-meta">
                    <span className="post-community">{communityName}</span>
                    <span className="post-author">Posted by {post.author}</span>
                    <span className="post-time">{post.createdAt}</span>
                  </div>

                  <h3 className="post-title">{post.title}</h3>
                  <p className="post-body">{post.body}</p>

                  {/* Apply Me button */}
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
                  // temporary fake AI output
                  setApplyResult(
                    `Based on "${applyingPost.title}", here's how it applies to your situation:\n\n` +
                      applyText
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

              <button className="btn-secondary" onClick={() => setApplyingPost(null)}>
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

