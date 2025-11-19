
import "../Dash.css";

const Home: React.FC = () => {
  return (
    <div className="dashboard-container">
      {/* LEFT SIDEBAR */}
      <aside className="sidebar">
        <h3>Your Communities</h3>
        <ul>
          <li>Business Strategy</li>
          <li>Investing</li>
          <li>Local Meetups</li>
          <li>Photography</li>
        </ul>

        <button className="join-btn">+ Join Community</button>
      </aside>

      {/* MAIN FEED */}
      <main className="feed">

        {/* Top Search Bar */}
        <div className="search-bar">
          <input type="text" placeholder="Search posts or communities..." />
        </div>

        {/* Post Composer */}
        <div className="composer">
          <textarea
            placeholder="Share your thoughts or ask a question..."
          ></textarea>
          <button className="post-btn">Post</button>
        </div>

        {/* Feed Section */}
        <div className="feed-content">
          <p className="empty-feed-msg">No posts yet — be the first to share something!</p>
        </div>
      </main>
    </div>
  );
};

export default Home;
