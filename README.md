# ChannelSurfer - Enterprise Real-Time Chat Server

A highly scalable, modular, and containerized real-time chat backend built with Go. Designed with enterprise architecture patterns, featuring private messaging, group chat routing, persistent storage, S3-compatible media handling, and comprehensive user profile management.

## 🏗️ Architecture Overview

This application separates infrastructure concerns from business logic using a clean, multi-package Go layout and Docker Compose.
```text
┌────────────┐   HTTP/WS   ┌──────────────────────────────────┐
│   Client   │ ──────────▶ │   Go API (Gin)                  │
│  (Browser) │             │  - JWT Auth                     │
└────────────┘             │  - REST Handlers                │
                           │  - WebSocket Hub                │
                           │  - Profile Management           │
                           └──────────┬───────────────────────┘
                                      │
                 ┌────────────────────┼────────────────────────────┐
                 │                    │                            │
                 ▼                    ▼                            ▼
        ┌────────────────┐  ┌─────────────────┐  ┌────────────────────┐
        │   PostgreSQL   │  │     MinIO       │  │   In-Memory Hub    │
        │ - Users        │  │ - Profile Pics  │  │ - Private Routes   │
        │ - Rooms        │  │ - Chat Media    │  │ - Group Routes     │
        │ - Messages     │  │ - Media URLs    │  │ - Connection Mgr   │
        │ - Profile Data │  │                 │  │ - Room Management  │
        └────────────────┘  └─────────────────┘  └────────────────────┘
```

## ✨ Key Features

### Core Messaging
- **Dual Messaging Routing:** Supports 1-on-1 private messaging and multi-user group chat rooms via a highly optimized, in-memory WebSocket Hub.
- **Polymorphic Data Model:** Uses a single `messages` table for both private and group chats, drastically simplifying database queries and indexing.
- **Real-Time Communication:** WebSocket-based instant messaging with automatic reconnection and message delivery status.

### User Management
- **Enterprise Auth:** Stateful JWT authentication applied to both REST endpoints and WebSocket connections (via query parameters).
- **Profile Management:** Full CRUD operations for user profiles including username and password updates.
- **Profile Pictures:** Upload, update, and delete profile pictures with automatic image optimization and MinIO storage.

### Media & Storage
- **Object Storage:** Decoupled media storage using MinIO (S3 compatible) for both chat media and profile pictures.
- **File Validation:** Automatic validation for image types (JPEG, PNG, GIF, WEBP) and size limits (5MB for profile pics).
- **URL Management:** Database only stores URL references, keeping the DB lean and fast.

### Architecture
- **Modular Design:** Strict separation of concerns (`/cmd`, `/internal/models`, `/internal/handlers`, `/internal/hub`).
- **Fully Containerized:** One command spins up the application, database, object storage, and database UI.
- **Scalable Design:** Architecture supports horizontal scaling with Redis Pub/Sub integration (future enhancement).

## 📁 Project Structure

```text
.
├── cmd/
│   └── server/
│       └── main.go                 # Application entry point & DI wiring
├── internal/
│   ├── config/
│   │   └── config.go               # DB, MinIO, and Env var initialization
│   ├── handlers/
│   │   ├── auth.go                 # Login & Registration logic
│   │   ├── chat.go                 # Message history & Media upload
│   │   ├── profile.go              # Profile management & picture upload
│   │   ├── room.go                 # Room creation & management
│   │   └── ws.go                   # WebSocket upgrade & Hub injection
│   ├── hub/
│   │   └── hub.go                  # WebSocket routing engine (Read/Write pumps)
│   ├── middleware/
│   │   └── auth.go                 # JWT validation middleware
│   └── models/
│       └── models.go               # GORM structs (User, Room, Message)
├── docker-compose.yml              # Multi-container orchestration
├── Dockerfile                      # Multi-stage Go build
├── init.sql                        # Database schema & indexes
├── Makefile                        # Developer shorthand commands
└── go.mod
```

## 🚀 Quick Start

### Prerequisites
* [Docker](https://docs.docker.com/get-docker/)
* [Docker Compose](https://docs.docker.com/compose/install/)
* [Make](https://www.gnu.org/software/make/) (Optional, but highly recommended)

### 1. Clone and Start Everything
Spin up the entire stack (Backend, Postgres, MinIO, pgAdmin) in detached mode:
```bash
git clone <your-repo-url>
cd ChannelSurfer
make run
```
*The server will be available at `http://localhost:8080`*

### 2. Infrastructure UIs
Once running, you can access the supporting services:
* **MinIO Console:** [http://localhost:9001](http://localhost:9001) (Credentials: `minioadmin` / `minioadmin`)
* **pgAdmin:** [http://localhost:5050](http://localhost:5050) (Credentials: `admin@admin.com` / `admin`)

## 🛠️ Development Workflow

Rebuilding Docker containers on every code change is slow. For active development, run the infrastructure in Docker and the Go code locally:

```bash
# 1. Start only Postgres and MinIO
make up

# 2. Run the Go API locally (auto-reloads on file save if using 'air', otherwise restart manually)
make dev
```

## 📖 API Documentation

### Authentication
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/register` | Register a new user | ❌ |
| `POST` | `/api/login` | Login and receive JWT | ❌ |
| `POST` | `/api/logout` | Logout and disconnect WebSocket | ✅ Bearer Token |

**Example Login Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

### Profile Management
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/profile` | Get current user profile | ✅ Bearer Token |
| `PUT` | `/api/profile` | Update username or password | ✅ Bearer Token |
| `POST` | `/api/profile/picture` | Upload profile picture | ✅ Bearer Token |
| `GET` | `/api/profile/picture` | Get profile picture URL | ✅ Bearer Token |

**Example Profile Response:**
```json
{
  "id": 1,
  "username": "alice",
  "profile_pic": "profile_pics/1-avatar.jpg",
  "created_at": "2024-01-01T00:00:00Z"
}
```

### Chat & Media
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/upload` | Upload image/video to MinIO | ✅ Bearer Token |
| `GET` | `/api/messages?type=private&id=2` | Get chat history | ✅ Bearer Token |
| `POST` | `/api/messages` | Send message via REST (fallback) | ✅ Bearer Token |

### Room Management
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/rooms` | List all public rooms | ✅ Bearer Token |
| `POST` | `/api/rooms` | Create a new room | ✅ Bearer Token |
| `POST` | `/api/rooms/:id/join` | Join a room | ✅ Bearer Token |
| `POST` | `/api/rooms/:id/leave` | Leave a room | ✅ Bearer Token |

### Real-Time WebSocket
Connect to the WebSocket server to send and receive messages instantly.
* **URL:** `ws://localhost:8080/ws?token=YOUR_JWT_TOKEN`

**Sending a Private Message Payload:**
```json
{
  "type": "message",
  "chat_type": "private",
  "chat_id": 2,
  "content": "Hello user 2!"
}
```

**Sending a Group Message Payload:**
```json
{
  "type": "message",
  "chat_type": "group",
  "chat_id": 1,
  "content": "Hello everyone in room 1!"
}
```

**Typing Indicator Payload:**
```json
{
  "type": "typing",
  "chat_id": 1,
  "is_typing": true
}
```

## ⚙️ Environment Variables

The application is configured via environment variables (defined in `docker-compose.yml`). 

| Variable | Description | Default |
| :--- | :--- | :--- |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_USER` | Database user | `chatuser` |
| `DB_PASSWORD` | Database password | `chatpassword` |
| `DB_NAME` | Database name | `chatdb` |
| `MINIO_ENDPOINT` | MinIO API address | `localhost:9000` |
| `MINIO_ACCESS_KEY` | MinIO access key | `minioadmin` |
| `MINIO_SECRET_KEY` | MinIO secret key | `minioadmin` |
| `JWT_SECRET` | Secret key for signing JWTs | `super_enterprise_secret_key` |

## 📱 Frontend Integration

The backend is designed to work seamlessly with the ChannelSurfer React frontend, which provides:

- **WhatsApp-inspired UI:** Clean, modern interface with dark theme
- **Real-time Updates:** Automatic message delivery without page refresh
- **Profile Management:** Full profile editing with picture upload
- **Room Management:** Create, join, and leave rooms
- **Message Status:** Send, delivered, and read receipts
- **Responsive Design:** Works on desktop and mobile devices

### Frontend Features:
- ✅ JWT Authentication with protected routes
- ✅ WebSocket integration for real-time messaging
- ✅ Profile picture upload and display
- ✅ Room creation and management
- ✅ Message history loading
- ✅ Typing indicators
- ✅ Message status tracking

## 🚧 Production Readiness & Future Enhancements

While this architecture is enterprise-grade in design, moving to a true production environment requires the following additions:

1. **Redis Pub/Sub:** Currently, the in-memory `Hub` only works on a single server instance. To scale the Go backend horizontally (e.g., `docker-compose up --scale backend=3`), Redis must be added to relay WebSocket events between distinct backend pods.

2. **Presigned URLs:** Currently, media is uploaded through the Go server (consuming backend bandwidth). Production apps should request a MinIO Presigned PUT URL via REST, and have the client browser upload directly to MinIO.

3. **Nginx/Traefik Reverse Proxy:** To handle TLS/SSL termination, serve MinIO media securely under the same domain, and manage WebSocket upgrade headers securely.

4. **Read Receipts & Typing Indicators:** Extending the WebSocket `Payload` struct with an `event_type` field (e.g., `message`, `typing`, `read`) to handle ephemeral states without database writes.

5. **Message Pagination:** Implement cursor-based pagination for message history to improve performance with large chat histories.

6. **Email Verification:** Add email verification flow for user registration.

7. **Rate Limiting:** Implement API rate limiting to prevent abuse.

8. **Message Encryption:** Add end-to-end encryption for private messages.

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- [Gin Web Framework](https://gin-gonic.com/)
- [GORM](https://gorm.io/)
- [MinIO](https://min.io/)
- [Gorilla WebSocket](https://github.com/gorilla/websocket)

---

**Built with ❤️**
```
