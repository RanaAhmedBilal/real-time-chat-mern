# Talkative

Talkative is a full-stack real-time chat application. It provides authentication,
direct and group conversations, live message delivery, typing indicators, read
receipts, and unread message counts.

## Features

- User registration and login with JWT authentication
- One-to-one and group chats
- Real-time messages and typing indicators with Socket.IO
- Unread message counts and read receipts
- Create, rename, and manage group chats
- MongoDB persistence
- Optional Redis adapter for Socket.IO across multiple server instances

## Tech Stack

- **Frontend:** React, React Router, Chakra UI, Redux Toolkit, TanStack Query
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Realtime:** Socket.IO
- **Scaling:** Redis adapter for Socket.IO

## Project Structure

```text
client/   React frontend
server/   Express API, MongoDB models, and Socket.IO server
```

## Architecture Diagrams

### System Overview

```mermaid
flowchart LR
    Browser["Browser<br/>React application"]

    subgraph Client["client/"]
        Pages["Pages<br/>Home and Chats"]
        Components["UI components"]
        Redux["Redux Toolkit<br/>Authentication state"]
        Query["TanStack Query<br/>Server data cache"]
        Axios["API client"]
        SocketClient["Socket.IO client"]
        Pages --> Components
        Components --> Redux
        Components --> Query
        Redux --> Axios
        Query --> Axios
        Components --> SocketClient
    end

    subgraph Server["server/"]
        Express["Express API"]
        Auth["JWT auth middleware"]
        Controllers["Route controllers"]
        Models["Mongoose models"]
        SocketServer["Socket.IO server"]

        Express --> Auth
        Auth --> Controllers
        Controllers --> Models
        SocketServer --> Models
    end

    Mongo[("MongoDB")]
    Redis[("Redis<br/>optional")]

    Browser --> Client
    Axios -->|"HTTP REST + Bearer JWT"| Express
    SocketClient -->|"Authenticated WebSocket"| SocketServer
    Models -->|"Read and write"| Mongo
    SocketServer -->|"Optional cross-instance broadcasts"| Redis
```

### Frontend Layout

```mermaid
flowchart TD
    App["App"]
    App --> Router["React Router"]
    Router --> Home["HomePage"]
    Router --> Chats["ChatPage"]

    Home --> AuthTabs["Login / Signup tabs"]
    AuthTabs --> Login["Login form"]
    AuthTabs --> Signup["Signup form"]

    Chats --> SocketProvider["SocketProvider"]
    SocketProvider --> SideDrawer["Side Drawer"]
    SocketProvider --> MyChats["My Chats"]
    SocketProvider --> ChatBox["Chat Box"]
    SocketProvider --> GroupDialog["Create / Manage Group Dialog"]

    SideDrawer --> UserSearch["User search"]
    UserSearch --> DirectChat["Open direct chat"]
    MyChats --> ChatSelection["Select chat"]
    ChatSelection --> ChatBox
    ChatBox --> MessageList["Messages"]
    ChatBox --> Typing["Typing indicator"]
    ChatBox --> Composer["Message composer"]
```

### Authentication and Login Flow

```mermaid
sequenceDiagram
    actor User
    participant UI as React Login / Signup
    participant API as Express API
    participant Auth as JWT Middleware
    participant DB as MongoDB
    participant Socket as Socket.IO

    User->>UI: Enter account details
    UI->>API: POST /api/user or /api/user/login
    API->>DB: Find or create user
    DB-->>API: User document
    API-->>UI: User data and signed JWT
    UI->>UI: Store auth token and user state
    UI->>Socket: Connect with Bearer token
    Socket->>Auth: Verify JWT
    Auth->>DB: Confirm user exists
    DB-->>Auth: User ID
    Auth-->>Socket: Authentication accepted
    Socket-->>UI: Connected
    UI->>API: Send authenticated REST requests
```

### Sending a Real-Time Message

```mermaid
sequenceDiagram
    actor Sender
    participant Client as React ChatBox
    participant API as Express API
    participant DB as MongoDB
    participant Socket as Socket.IO Server
    participant Redis as Redis Adapter
    actor Recipient

    Sender->>Client: Type and send a message
    Client->>API: POST /api/messages
    API->>DB: Validate chat and save Message
    DB-->>API: Saved message
    API-->>Client: HTTP 201 response
    Client->>Socket: Emit "new message" with message ID
    Socket->>DB: Load message and chat members
    DB-->>Socket: Populated message

    opt Redis is configured
        Socket->>Redis: Broadcast to other server instances
        Redis-->>Socket: Broadcast accepted
    end

    Socket-->>Recipient: "message received"
    Socket-->>Client: Delivery acknowledgment
    Recipient->>Recipient: Update chat and unread state
```

### Typing and Read Indicators

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Typing: User starts typing
    Typing --> Idle: User stops typing or message is sent

    Idle --> Unread: Recipient has new message
    Unread --> Read: Open chat and mark messages read
    Read --> Idle: Selection remains stable
```

### MongoDB Data Model

```mermaid
erDiagram
    USER {
        ObjectId _id PK
        string name
        string email UK
        string password
        string pic
        boolean isAdmin
    }

    CHAT {
        ObjectId _id PK
        string chatName
        boolean isGroupChat
        ObjectId latestMessage FK
        ObjectId groupAdmin FK
    }

    MESSAGE {
        ObjectId _id PK
        ObjectId sender FK
        string content
        ObjectId chat FK
        datetime createdAt
        datetime updatedAt
    }

    CHAT_USER {
        ObjectId chatId FK
        ObjectId userId FK
    }

    MESSAGE_READ_USER {
        ObjectId messageId FK
        ObjectId userId FK
    }

    USER ||--o{ CHAT_USER : belongs_to
    CHAT ||--o{ CHAT_USER : contains
    USER ||--o{ MESSAGE : sends
    CHAT ||--o{ MESSAGE : contains
    USER ||--o{ MESSAGE_READ_USER : reads
    MESSAGE ||--o{ MESSAGE_READ_USER : read_by
    CHAT o|--o| MESSAGE : latest_message
    CHAT o|--o| USER : group_admin
```

### Request and State Flow

```mermaid
flowchart LR
    Event["User action"]
    Component["React component"]
    Cache["TanStack Query cache"]
    Redux["Redux auth state"]
    Axios["Axios API client"]
    Server["Express controller"]
    Mongo[("MongoDB")]
    Socket["Socket.IO event"]

    Event --> Component
    Component -->|"Read auth or UI state"| Redux
    Component -->|"REST request"| Axios
    Axios -->|"Bearer JWT"| Server
    Server --> Mongo
    Mongo --> Server
    Server -->|"JSON response"| Axios
    Axios --> Cache
    Cache --> Component

    Component -->|"Realtime emit"| Socket
    Socket -->|"Broadcast / acknowledgment"| Component
```

## Prerequisites

- Node.js 18 or later
- MongoDB running locally or a MongoDB connection URI
- Redis only if you want to enable the optional Socket.IO Redis adapter

## Setup

### 1. Install dependencies

From the project root:

```powershell
cd server
npm install

cd ..\client
npm install
```

### 2. Configure the server

Copy the example environment file:

```powershell
cd ..\server
Copy-Item .env.example .env
```

Update `.env` as needed:

```dotenv
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/talkative
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_URL=http://localhost:3000,http://127.0.0.1:3000
SEED_USER_PASSWORD=replace-with-a-local-test-password

# Optional Socket.IO scaling
# REDIS_URL=redis://127.0.0.1:6379
```

`CLIENT_URL` is a comma-separated list of allowed frontend origins.
`JWT_SECRET` and `SEED_USER_PASSWORD` must be replaced before real use.

### 3. Start MongoDB

Ensure MongoDB is available at `MONGO_URI`. The default development setup uses
`mongodb://127.0.0.1:27017/talkative`.

### 4. Seed sample users and chats

The seed script creates three demo users and sample direct and group chats:

```powershell
npm run seed
```

Demo accounts:

| Name | Email | Password |
| --- | --- | --- |
| Alex Johnson | `alex@example.test` | Value of `SEED_USER_PASSWORD` |
| Sam Rivera | `sam@example.test` | Value of `SEED_USER_PASSWORD` |
| Taylor Kim | `taylor@example.test` | Value of `SEED_USER_PASSWORD` |

If `SEED_USER_PASSWORD` is not set, the seed script uses `password123`.

### 5. Start the backend

In the `server` directory:

```powershell
npm run dev
```

The API and Socket.IO server listen on `http://localhost:5000` by default.

### 6. Start the frontend

Open another terminal in the `client` directory:

```powershell
npm start
```

Open `http://localhost:3000` in a browser.

### Production deployment

Build the frontend and copy its output into the server's `build/` directory:

```powershell
cd client
npm run build
New-Item -ItemType Directory -Force ..\server\build | Out-Null
Copy-Item .\build\* ..\server\build -Recurse -Force
```

Deploy with the `server/` directory as the service root and `npm start` as the
start command. The production server serves the frontend from `server/build/`.
Build output is gitignored, so the deployment build step must generate or copy
these files; they will not be included by pushing the repository alone.

After deployment, open the public URL assigned to the server (for example,
`https://your-app.example.com/`). The frontend is served from `/`; do not add
`/build` to the URL. The API remains available under `/api/`, and
`/health` can be used to check server status.

## Available Commands

### Backend

Run from `server/`:

```powershell
npm run dev    # Development server with Nodemon
npm start      # Production server
npm run seed   # Seed demo users and chats
npm test       # Run Node tests
```

### Frontend

Run from `client/`:

```powershell
npm start      # Development server
npm run build  # Production build
npm test       # Run React tests
```

## API Overview

All protected endpoints require an `Authorization: Bearer <token>` header.

| Area | Endpoints |
| --- | --- |
| Users | `/api/user`, `/api/user/login`, `/api/user/profile`, `/api/user/:id` |
| Chats | `/api/chats`, `/api/chats/group`, `/api/chats/rename`, `/api/chats/groupadd`, `/api/chats/groupremove` |
| Messages | `/api/messages`, `/api/messages/unread`, `/api/messages/:chatId`, `/api/messages/:chatId/read` |
| Health | `/health` |

## Redis Adapter

Set `REDIS_URL` to enable Redis-backed Socket.IO broadcasts across server
instances. Without it, all real-time events remain local to a single server
process.

## License

No license has been declared for this project.
