# 🌍 LocalLens – Discover Your Local World

<p align="center">
  <strong>An AI-powered, location-based event discovery platform.</strong>
  <br/>
  Discover events, explore opportunities, and find people to build with.
</p>

<p align="center">
  <a href="https://locallens-frontend.onrender.com">🌐 Live Website</a> •
  <a href="https://github.com/Chaitanya20076/Locallens">💻 GitHub Repository</a>
</p>

---

## 🚀 About the Project

Finding interesting events shouldn't mean searching through countless websites, social media pages and community groups.

Hackathons, workshops, college fests, concerts and networking opportunities are happening all around us, but discovering them at the right time can be difficult.

**LocalLens brings these opportunities together in one place.**

LocalLens is an AI-powered, location-based event discovery platform designed to help users explore events, discover new opportunities and connect with people who share similar interests.

## ✨ Features

### 📍 Local Event Discovery
- Discover events and opportunities happening around you.
- Explore technical and non-technical events.
- View event dates, venues, descriptions and registration information.
- Aggregate event listings from multiple sources.

### 🤖 AI-Powered Event Guide
- Discover events using natural language queries.
- Get recommendations based on interests and preferences.
- Interact with an AI-powered conversational assistant.
- Explore platform features through conversational interactions.
- Multilingual query support.

### 👥 Teammate Matching
- Find potential teammates for hackathons and events.
- Create searches describing required skills and collaborators.
- Discover people with relevant interests and technical skills.
- Connect with potential teammates through real-time chat.

### 🔐 Authentication & Profiles
- Firebase-powered user authentication.
- Personalised user experience.
- User profile management.

### 📅 Event Management
- Explore and manage hosted events.
- View event information and registrations.
- Manage personal event schedules.

### 🛡️ Event Verification
- Backend verification workflows for hosted events.
- Event information checks designed to improve listing reliability.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Styling | Tailwind CSS, CSS |
| Backend | Node.js, Express.js |
| Database | Firebase Firestore |
| Authentication | Firebase Authentication |
| AI Integration | Sarvam AI |
| Web Search | Tavily |
| Event Sources | Brabble, Scrappa |
| Real-time Communication | Socket.IO |
| Deployment | Render |

## 📸 Application Screenshots

### Homepage
![LocalLens Homepage](assets/screenshots/homepage.png)

### Event Discovery
![LocalLens Event Discovery](assets/screenshots/events.png)

### Teammate Matching
![LocalLens Teammate Matching](assets/screenshots/teammates.png)

### AI Guide
![LocalLens AI Guide](assets/screenshots/ai-guide.png)

## 🏗️ How It Works

1. Users explore LocalLens to discover events and opportunities.
2. Event listings are gathered through integrated event sources.
3. AI-powered capabilities help users find relevant opportunities using natural language.
4. Users can explore events, interact with the AI Guide and discover potential teammates.
5. Firebase supports authentication and application data management.
6. Backend services handle API requests, integrations and real-time communication.

## 🌐 Live Deployment

**Explore the platform:**  
[https://locallens-frontend.onrender.com](https://locallens-frontend.onrender.com)

## 💻 Running Locally

### Prerequisites
- Node.js and npm
- Git
- Firebase project configuration
- Required API credentials for the integrations

### 1. Clone the Repository

```bash
git clone https://github.com/Chaitanya20076/Locallens.git
cd Locallens
```

### 2. Install Dependencies

Install frontend dependencies:

```bash
cd frontend
npm install
```

Install backend dependencies:

```bash
cd ../backend
npm install
```

### 3. Configure Environment Variables

Create the required environment files using the configuration expected by the frontend and backend.

Frontend environment example:

```env
VITE_API_BASE_URL=http://localhost:5000
```

Configure your Firebase credentials, Firebase Admin SDK credentials, AI API keys and other required integration variables.

Never commit private keys, API secrets or service-account credentials to the repository.

### 4. Start the Backend

From the backend directory, run the start command configured in its `package.json`.

### 5. Start the Frontend

From the frontend directory:

```bash
npm run dev
```

Open the local URL provided by Vite.

## 🏆 Recognition – SustainX 2026–27

LocalLens was presented at **SustainX 2026–27**, the Community Project Exhibition organised by the Department of Computer Science & Engineering at RNS Institute of Technology.

The exhibition brought together 211 participating teams, with 75 teams shortlisted to present their projects before external evaluators.

Across five project tracks, 15 prizes were awarded.

<blockquote>
🥈 **Second Prize – Track 4**

IoT, Wireless Sensor Networks & Sustainable Development
</blockquote>

A memorable milestone for our team and an encouraging recognition of the work put into LocalLens.

## 👨‍💻 Team

**Developed by:**
- Chaitanya N
- Chirag Gundmi Holla
- K Yatish
- Bandarupalli Dharma Teja

**Project Guide:** Prasanna Kumar HM

**Coordinator:** Bhagyashree Ambore

## 🙏 Acknowledgements

We sincerely thank **RNS Institute of Technology (RNSIT)** and the Department of Computer Science & Engineering for providing us with the opportunity and platform to develop and present our project.

Special thanks to our project guide, **Prasanna Kumar HM**, and coordinator, **Bhagyashree Ambore**, for their guidance and support throughout the journey.

We are equally grateful to our teammates for their collaboration, contributions and commitment.

## 🔮 What's Next?

LocalLens is an ongoing effort, and there is plenty of room to improve and expand.

Our future direction includes:
- Expanding event-source integrations.
- Improving personalised event recommendations.
- Enhancing event verification and information reliability.
- Improving teammate discovery and collaboration.
- Expanding multilingual AI capabilities.
- Making the platform more seamless across devices.

---

<p align="center">
  <strong>LocalLens – Your city is full of moments waiting to be discovered.</strong>
  <br/>
  Made with ❤️ by Team LocalLens
</p>
