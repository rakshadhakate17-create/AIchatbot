# AI Chatbot – Full-Stack Application

A full-stack AI-powered chatbot application that enables users to interact with an AI assistant in real time. The application provides secure authentication, chat management, conversation history, and AI-generated responses through Google's Gemini API.

## 🚀 Features

- **User Authentication:** Secure user registration and login using JWT.
- **AI-Powered Conversations:** Generate intelligent responses using Google Gemini.
- **Real-Time Communication:** WebSocket-based communication.
- **Chat Management:** Create, view, update, and manage conversations.
- **Message History:** Store and retrieve previous conversations.
- **Message Feedback:** Like and dislike AI-generated responses.
- **User Settings:** Manage chatbot preferences.
- **Responsive Interface:** Modern frontend built with Next.js and Tailwind CSS.
- **Secure Backend:** Spring Security and JWT-based authentication.
- **Database Integration:** MongoDB for storing application data.

## 🛠️ Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS

### Backend
- Java 21
- Spring Boot
- Spring Security
- Spring Data MongoDB
- JWT Authentication
- WebSocket

### Database
- MongoDB

### AI Integration
- Google Gemini API

### Development Tools
- Git
- GitHub
- Maven
- npm

## 📁 Project Structure

```text
AI-Chatbot/
│
├── Backend/
│   └── backend/
│       ├── src/
│       │   ├── main/
│       │   │   ├── java/com/AIChatbot/backend/
│       │   │   │   ├── config/
│       │   │   │   ├── controller/
│       │   │   │   ├── dto/
│       │   │   │   ├── entity/
│       │   │   │   ├── exception/
│       │   │   │   ├── repository/
│       │   │   │   ├── security/
│       │   │   │   └── service/
│       │   │   └── resources/
│       │   └── test/
│       ├── pom.xml
│       └── mvnw
│
├── frontend/
│   ├── app/
│   ├── lib/
│   ├── public/
│   ├── package.json
│   └── next.config.ts
│
├── .gitignore
└── README.md
```

## ⚙️ Prerequisites

Install the following before running the application:

- Java Development Kit (JDK) 21
- Node.js and npm
- MongoDB database (local or MongoDB Atlas)
- Google Gemini API key
- Git

## 🔧 Configuration

### Backend Configuration

Navigate to:

`Backend/backend/src/main/resources/application.properties`

Configure the required environment variables:

```properties
spring.application.name=backend

spring.mongodb.uri=${MONGODB_URI}

app.jwt.secret=${JWT_SECRET}
app.jwt.expiration=86400000

gemini.api-key=${GEMINI_API_KEY}
```

Set the environment variables on your system:

- `MONGODB_URI` – MongoDB connection URI
- `JWT_SECRET` – Secure JWT signing secret
- `GEMINI_API_KEY` – Google Gemini API key

**Important:** Never commit actual API keys, database credentials, JWT secrets, or other sensitive information to GitHub.

## ▶️ Run the Backend

Open a terminal:

```powershell
cd Backend/backend
```

Run the Spring Boot application:

```powershell
.\mvnw.cmd spring-boot:run
```

The backend will run on the configured Spring Boot port (typically `8080`).

## ▶️ Run the Frontend

Open another terminal:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Open the application:

http://localhost:3000

## 🔄 Application Architecture

1. Users interact with the chatbot through the Next.js frontend.
2. The frontend communicates with the Spring Boot backend through REST APIs.
3. JWT authentication secures protected backend endpoints.
4. The backend processes chat requests and communicates with Google Gemini.
5. MongoDB stores user information, conversations, and messages.
6. WebSocket communication supports real-time chat functionality.
7. Users can review previous conversations and provide feedback on AI responses.

## 🔐 Security

- JWT-based authentication.
- Password hashing using BCrypt.
- Protected API endpoints.
- Environment-based configuration for sensitive credentials.
- Secure backend access controls.

## 🌱 Future Improvements

- Cloud deployment.
- Automated testing and CI/CD integration.
- Enhanced AI conversation management.
- Additional chatbot customization options.

## 👨‍💻 Author

**Raksha Dhakate**

GitHub: [rakshadhakate17-create](https://github.com/rakshadhakate17-create)

## 📄 License

This project is available for educational and portfolio purposes. Add a formal open-source license if you intend to permit reuse and redistribution.

## ?? Live Deployment

- **Frontend:** [Visit AI Chatbot](https://ai-chatbot-frontend-5qasmnn9o-full-stack-labs1.vercel.app/)
- **Backend:** [Visit Spring Boot Backend](https://aichatbot-1-a1dj.onrender.com)

The frontend is deployed on Vercel, and the backend is deployed on Render.
