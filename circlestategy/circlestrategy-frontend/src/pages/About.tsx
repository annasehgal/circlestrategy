import React from "react";
import "../About.css";

const About = () => {
  return (
    <>
      {/* Intro block (what CircleStrategy is) */}
      <section className="about-intro">
        <h1>Welcome to CircleStrategy</h1>
        <p></p>
        <p>
          CircleStrategy is a web platform built to connect learners, mentors, and local
          businesses. Our goal is to create a safe space where anyone can share knowledge,
          learn new strategies, and build real-world connections.
        </p>
        <p>
          Users can post about topics like investing, business, or personal development and
          explore, discuss, or try out those ideas through our interactive
          <strong> “Apply Now”</strong> feature. AI-powered summaries make complex topics
          easier to understand.
        </p>
        <p>
          Local businesses that partner with us are called <strong>“CirclePartners.”</strong>{" "}
          These venues can host workshops, study sessions, and networking events, allowing
          users to reserve spaces, check in safely, and leave reviews.
        </p>
        <p>
          CircleStrategy brings people, ideas, and local communities together, helping
          everyone build connections, build strategies, and build community.
        </p>
      </section>

      {/* Row 1: text left, image right */}
      <section className="about-row">
        <div className="about-text">
          <h2>Meet Anna</h2>
          <p>
            Hello My name is Anna Sehgal. I am currently a Junior at CSU Chico. I am majoring in Computer Science, and have a minor in Business Administration. Due to moving a lot in my life, up until high school, I have been to a total of 11 different schools.
                I am interested in travelling, jewelry making, coding, listening to music, and learning new things. I currently know three languages: Hindi (native), English(almost-native), French (intermediate), and basics of other languages of different countries I have visited.
                In terms of goals, I want to travel more, get a good internship, but I am also quite interested in going on my own path possibly in future and open a startup as I am slowly discovering what people need and improving my skills. I am also great at adapting to new things under pressure.</p>
                <p>Fun Fact about me: I have lived in four different countries (India, South Africa, Malaysia, and now United States) and love learning about new cultures.</p>
                <p>In addition, I like building websites (have mostly done the front-end part) during hackathons and some self-learning. I have used various frameworks like React.js, React Native, HTML, CSS, JavaScript, Svelte, Typescript, Next.js, etc. </p>
                <p>You can connect with me on linkedin on the link: <a href="https://www.linkedin.com/in/annasehgal/" target="_blank">My LinkedIn</a>
          </p>
        </div>
        <div className="about-image">
          <img src="/images/placeholder.jpeg" alt="Co-founder of CircleStrategy" />
        </div>
      </section>

      {/* Row 2: image left, text right */}
      <section className="about-row">
        <div className="about-image">
          <img src="/images/Lauren.JPG" alt="Co-founder of CircleStrategy" />
        </div>
        <div className="about-text">
          <h2>Meet Lauren</h2>
          <p>
            My name is Lauren Runion. I am currently a third year computer science student. I recently added a business minor to my major.
             My hobbies include Scuba diving, photography, Snowboarding and coding. I am not yet sure what I want to do, but I am interested 
             in machine learning and AI as well as law and possibly law school. I am excited to be in this class and learn about web developement :)
          </p>
        </div>
      </section>
    </>
  );
};

export default About;

