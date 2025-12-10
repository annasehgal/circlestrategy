import { useEffect, useState, useMemo } from "react";
import api from "../api/axios";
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
};

type FeedFilter = "my" | "all";

const Dash = () => {
      // --- Hardcoded fallback items ---
    const hardcodedCommunity: Community = {
      id: 999999,
      name: "Starter Community",
      joined: true,
    };

    const hardcodedPost: Post = {
      id: 999999,
      communityId: 999999,
      author: "System",
      title: "Welcome!",
      body: "This is your first post. Create more to build your feed.",
    };

  const [communities, setCommunities] = useState<Community[]>([
    hardcodedCommunity
  ]);

  const [posts, setPosts] = useState<Post[]>([
    hardcodedPost
  ]);
  const [currentUser, setCurrentUser] = useState<{ username: string } | null>(null);

  const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("my");

  // Composer
  const [isComposing, setIsComposing] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState("");
  const [newPostBody, setNewPostBody] = useState("");
  const [composeCommunityId, setComposeCommunityId] = useState<number | null>(null);

  // Create community
  const [communityNameInput, setCommunityNameInput] = useState("");

  // Apply Modal
  const [applyingPost, setApplyingPost] = useState<Post | null>(null);
  const [applyText, setApplyText] = useState("");
  const [applyResult, setApplyResult] = useState("");

  // ---------------------------
  // LOAD USER
  // ---------------------------
  useEffect(() => {
    api.get("/auth/user/")
      .then(res => setCurrentUser(res.data))
      .catch(err => console.error("User load error:", err));
  }, []);

  // ---------------------------
  // LOAD COMMUNITIES
  // ---------------------------
  useEffect(() => {
    api.get("/communities/")
      .then((res) => {
        setCommunities((prev) => [
          prev[0],       // keep hardcoded community
          ...res.data    // append backend communities
        ]);
      })
      .catch((err) => console.error("Community load error:", err));
  }, []);


  // ---------------------------
  // LOAD POSTS
  // ---------------------------
  useEffect(() => {
    api.get("/posts/")
      .then((res) => {
        setPosts((prev) => [
          prev[0],       // keep hardcoded post
          ...res.data    // append backend posts
        ]);
      })
      .catch((err) => console.error("Post load error:", err));
  }, []);

  // ---------------------------
  // JOIN / LEAVE COMMUNITY
  // ---------------------------
  const toggleJoinCommunity = async (id: number) => {
    try {
      await api.post(`/communities/${id}/join/`);
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, joined: !c.joined } : c
        )
      );
    } catch (error) {
      console.error("Join/Leave Error:", error);
      alert("Could not update community membership.");
    }
  };

  // ---------------------------
  // CREATE COMMUNITY
  // ---------------------------
  const handleCreateCommunity = async () => {
    const name = communityNameInput.trim();
    if (!name) return;

    try {
      const res = await api.post("/communities/", {
        name,
        description: ""   // backend requires but we ignore it
      });

      setCommunities([...communities, res.data]);
      setCommunityNameInput("");

    } catch (error) {
      console.error("Create community error:", error);
      alert("Could not create community.");
    }
  };

  // ---------------------------
  // FILTER COMMUNITIES
  // ---------------------------
  const filteredCommunities = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return communities.filter((c) =>
      c.name.toLowerCase().includes(term)
    );
  }, [communities, searchTerm]);

  const myCommunities = filteredCommunities.filter((c) => c.joined);
  const otherCommunities = filteredCommunities.filter((c) => !c.joined);

  // ---------------------------
  // FILTER POSTS
  // ---------------------------
  const filteredPosts = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return posts.filter((post) => {
      const matchesSearch =
        !term ||
        post.title.toLowerCase().includes(term) ||
        post.body.toLowerCase().includes(term) ||
        post.author.toLowerCase().includes(term);

      const matchesCommunity =
        selectedCommunityId === null ||
        post.communityId === selectedCommunityId;

      const isInMyCommunities =
        communities.find((c) => c.id === post.communityId)?.joined ?? false;

      const matchesFilter =
        feedFilter === "all" || isInMyCommunities;

      return matchesSearch && matchesCommunity && matchesFilter;
    });
  }, [posts, selectedCommunityId, searchTerm, feedFilter, communities]);

  // ---------------------------
  // CREATE POST
  // ---------------------------
  const handleCreatePost = async () => {
    if (!newPostTitle.trim() || !newPostBody.trim()) return;

    const communityId =
      composeCommunityId ??
      selectedCommunityId ??
      (myCommunities[0]?.id ?? null);

    if (!communityId) {
      alert("You must join a community first.");
      return;
    }

    try {
      const res = await api.post("/posts/", {
        community: communityId,
        title: newPostTitle.trim(),
        body: newPostBody.trim(),
      });

      setPosts([res.data, ...posts]);
    } catch (error) {
      console.error("Create post error:", error);
      alert("Could not create post.");
    }

    setIsComposing(false);
    setNewPostTitle("");
    setNewPostBody("");
    setComposeCommunityId(null);
  };

  // ---------------------------
  // DELETE POST
  // ---------------------------
  const deletePost = async (id: number) => {
    try {
      await api.delete(`/posts/${id}/`);
      setPosts(prev => prev.filter(p => p.id !== id));
    } catch (error) {
      console.error("Delete post error:", error);
      alert("Could not delete post.");
    }
  };

  return (
    <div className="dashboard-container">
      {/* LEFT SIDEBAR */}
      <aside className="sidebar">
        <h3>My Communities</h3>
        <ul>
          {myCommunities.map((c) => (
            <li
              key={c.id}
              className={selectedCommunityId === c.id ? "active-community" : ""}
            >
              <span onClick={() => setSelectedCommunityId(c.id)}>{c.name}</span>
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
              <button className="heart-btn" onClick={() => toggleJoinCommunity(c.id)}>
                ❤️
              </button>
            </li>
          ))}
        </ul>

        {/* CREATE COMMUNITY */}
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
                    (myCommunities[0]?.id ?? "")
                  }
                  onChange={(e) => setComposeCommunityId(Number(e.target.value))}
                >
                  {communities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.joined ? "(joined)" : ""}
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
                  onClick={handleCreatePost}
                  disabled={!newPostTitle.trim() || !newPostBody.trim()}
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
              setSelectedCommunityId(null);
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

              const isOwner = currentUser?.username === post.author;

              return (
                <article key={post.id} className="post-card">
                  <div className="post-meta">
                    <span className="post-community">{communityName}</span>
                    <span className="post-author">Posted by {post.author}</span>

                    {isOwner && (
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

        {/* APPLY MODAL */}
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
                onClick={() =>
                  setApplyResult(
                    `Based on "${applyingPost.title}", here's how it applies to your situation:\n\n${applyText}`
                  )
                }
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
