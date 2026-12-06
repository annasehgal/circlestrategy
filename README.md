[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/r4x5M2S-)
[![Open in Codespaces](https://classroom.github.com/assets/launch-codespace-2972f46106e565e64193e422d61a12cf1da4916b45550586e14ef0a7c637dd04.svg)](https://classroom.github.com/open-in-codespaces?assignment_repo_id=21374595)

# CircleStrategy

A full-stack community learning and mentorship platform that enables users to share strategies, join topic-based communities, and connect with verified local businesses for in-person collaboration.

**Live Website:** https://circlestrategy.net/ (currently shut down on GCP)
[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/annasehgal/circlestrategy?utm_source=readme&utm_medium=badge)
---

# Project Overview

CircleStrategy is a full-stack web application designed to encourage collaborative learning and community engagement. Users can create strategy posts, participate in topic-based communities, interact with other members, and connect with verified businesses for in-person collaboration.

The application combines a React frontend with a Django REST backend and is deployed on Google Cloud Platform using Docker.

---

# Objectives

The primary goals of this project were to:

- Develop a scalable full-stack web application.
- Implement secure user authentication and RESTful APIs.
- Deploy a production-ready application using Google Cloud Platform.
- Gain experience with cloud infrastructure, containerization, and collaborative software development.

---

# Technologies Used

### Frontend

- React
- TypeScript
- HTML
- CSS
- Bootstrap

### Backend

- Django
- Django REST Framework

### Database

- Google Cloud SQL (PostgreSQL)

### Cloud & DevOps

- Docker
- Google Cloud Platform
- Artifact Registry
- Managed Instance Groups
- Load Balancer
- SSL
- DNS
- Nginx
- Gunicorn

### AI Integration

- OpenAI API for post summaries

---

# Methodology

The project follows a client-server architecture.

- React communicates with Django REST APIs.
- PostgreSQL stores user and application data.
- Docker containers package both frontend and backend services.
- Google Cloud Platform hosts the application using managed virtual machines behind a load balancer.

Additional functionality includes AI-generated summaries and experimental location sharing features.

---

# Results

The completed application successfully demonstrates:

- Full-stack web development
- Cloud deployment on Google Cloud Platform
- Docker containerization
- REST API communication
- AI-assisted post summaries
- Multi-instance deployment behind a load balancer
- Community and business networking features

The application is publicly deployed and accessible online.

---

# My Contributions

My contributions included:

- Backend development
- REST API implementation
- Google Cloud deployment
- Docker containerization
- Infrastructure configuration
- Deployment debugging
- Project documentation

---

# Installation

## Backend

```bash
pip install -r requirements.txt
```

## Frontend

```bash
npm install
npm run build
```

---

# Future Improvements

- Improve location-sharing privacy controls.
- Expand AI-powered recommendations.
- Add real-time messaging.
- Improve moderation features.
- Continue enhancing scalability and deployment.

---

# License

Apache 2.0
