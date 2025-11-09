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
            Add About Info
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

