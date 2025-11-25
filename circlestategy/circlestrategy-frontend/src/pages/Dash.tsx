import { useState, useMemo } from "react";
import "../Dash.css";

type Community = {
  id: number;
  name: string;
};

type Post = {
  id: number;
  communityId: number;
  author: string;
  body: string;
  createdAt: string;
};

type FeedFilter = "my" | "all";


const Dash = () => {
  // some starter communities
  const [communities] = useState<Community[]>([
    { id: 1, name: "Business Strategy" },
    { id: 2, name: "Investing" },
    { id: 3, name: "Local Meetups" },
    { id: 4, name: "Photography" },
  ]);

  // some starter posts
  const [posts, setPosts] = useState<Post[]>([
    {
      id: 1,
      communityId: 1,
      author: "Alex",
      body: "What are your favorite books on business strategy?",
      createdAt: "Today",
    },
    {
      id: 2,
      communityId: 2,
      author: "Jordan",
      body: "Does anyone have a beginner-friendly investing strategy?",
      createdAt: "Yesterday",
    },
  ]);

  const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(
    null
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [newPostBody, setNewPostBody] = useState("");
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("my");


  // filter communities by search
  const filteredCommunities = useMemo(() => {
    const term = searchTerm.toLowerCase();
    if (!term) return communities;
    return communities.filter((c) => c.name.toLowerCase().includes(term));
  }, [communities, searchTerm]);

  // filter posts by search + selected community
const filteredPosts = useMemo(() => {
  const term = searchTerm.toLowerCase();

  // communities considered “mine” – later this can be user-specific
  const myCommunityIds = new Set(communities.map((c) => c.id));

  return posts.filter((post) => {
    const matchesCommunitySelection =
      selectedCommunityId === null || post.communityId === selectedCommunityId;

    const matchesSearch =
      !term ||
      post.body.toLowerCase().includes(term) ||
      post.author.toLowerCase().includes(term);

    // filter mode:
    // "my"  -> only posts in my communities
    // "all" -> posts from anywhere
    const matchesFilter =
      feedFilter === "all" || myCommunityIds.has(post.communityId);

    return matchesCommunitySelection && matchesSearch && matchesFilter;
  });
}, [posts, selectedCommunityId, searchTerm, feedFilter, communities]);


  const handleCreatePost = () => {
    if (!newPostBody.trim()) return;

    // if no community selected, just use the first one
    const communityId =
      selectedCommunityId ?? (communities[0] ? communities[0].id : 1);

    const newPost: Post = {
      id: posts.length + 1,
      communityId,
      author: "You",
      body: newPostBody.trim(),
      createdAt: "Just now",
    };

    setPosts([newPost, ...posts]);
    setNewPostBody("");
    setIsComposing(false);
  };

  return (
    <div className="dashboard-container">
      {/* LEFT SIDEBAR */}
      <aside className="sidebar">
        <h3>Your Communities</h3>

        {filteredCommunities.length === 0 ? (
          <p className="empty-sidebar-msg">No communities match that search.</p>
        ) : (
          <ul>
            {filteredCommunities.map((community) => (
              <li
                key={community.id}
                className={
                  community.id === selectedCommunityId ? "active-community" : ""
                }
                onClick={() => setSelectedCommunityId(community.id)}
              >
                {community.name}
              </li>
            ))}
          </ul>
        )}

        <button className="join-btn">+ Create / Join Community</button>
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
              <textarea
                placeholder={
                  selectedCommunityId
                    ? "Write a post for this community..."
                    : "Write a post (will go to your first community)..."
                }
                value={newPostBody}
                onChange={(e) => setNewPostBody(e.target.value)}
              />
              <div className="composer-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setIsComposing(false);
                    setNewPostBody("");
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleCreatePost}
                  disabled={!newPostBody.trim()}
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
                communities.find((c) => c.id === post.communityId)?.name ??
                "Unknown";
              return (
                <article key={post.id} className="post-card">
                  <div className="post-meta">
                    <span className="post-community">{communityName}</span>
                    <span className="post-author">Posted by {post.author}</span>
                    <span className="post-time">{post.createdAt}</span>
                  </div>
                  <p className="post-body">{post.body}</p>
                </article>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};

export default Dash;
