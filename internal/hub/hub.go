package hub

import (
	"ChannelSurfer/internal/config"
	"ChannelSurfer/internal/models"
	"encoding/json"
	"log"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

type Client struct {
	ID       uint
	Username string
	Conn     *websocket.Conn
	Send     chan []byte
}

type Payload struct {
	SenderID uint   `json:"sender_id"`
	ChatType string `json:"chat_type"`
	ChatID   uint   `json:"chat_id"`
	Content  []byte `json:"Content"`
}

type Hub struct {
	Clients    map[uint]*Client
	Rooms      map[uint]map[uint]bool
	Register   chan *Client
	Unregister chan *Client
	Broadcast  chan *Payload
	mu         sync.RWMutex
}

type IncomingMessage struct {
	ChatType string `json:"chat_type"`
	ChatID   uint   `json:"chat_id"`
	Content  string `json:"content"`
	MediaURL string `json:"media_url"`
}

func NewHub() *Hub {
	return &Hub{
		Clients:    make(map[uint]*Client),
		Rooms:      make(map[uint]map[uint]bool),
		Register:   make(chan *Client),
		Unregister: make(chan *Client),
		Broadcast:  make(chan *Payload),
	}
}

func (h *Hub) Run() {
	for {
		select {
		case client := <-h.Register:
			h.Clients[client.ID] = client
			log.Printf("User %d (%s) connected\n", client.ID, client.Username)

		case client := <-h.Unregister:
			if _, ok := h.Clients[client.ID]; ok {
				delete(h.Clients, client.ID)
				close(client.Send)
				h.mu.Lock()
				for roomID := range h.Rooms {
					delete(h.Rooms[roomID], client.ID)
				}
				h.mu.Unlock()
			}
		case payload := <-h.Broadcast:
			if payload.ChatType == "private" {
				if client, ok := h.Clients[payload.ChatID]; ok {
					client.Send <- payload.Content
				}
				if sender, ok := h.Clients[payload.SenderID]; ok {
					sender.Send <- payload.Content
				}

			} else if payload.ChatType == "group" {
				h.mu.RLock()
				roomMembers, ok := h.Rooms[payload.ChatID]
				h.mu.RUnlock()

				if ok {
					for userID := range roomMembers {
						if client, ok := h.Clients[userID]; ok {
							client.Send <- payload.Content
						}
					}
				}
			}
		}
	}
}

func (h *Hub) JoinRoom(userID, roomID uint) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.Rooms[roomID] == nil {
		h.Rooms[roomID] = make(map[uint]bool)
	}
	h.Rooms[roomID][userID] = true
}

func (c *Client) ReadPump(h *Hub) {
	defer func() {
		h.Unregister <- c
		c.Conn.Close()
	}()

	for {
		_, msg, err := c.Conn.ReadMessage()
		if err != nil {
			break
		}

		// Parse the incoming JSON
		var incoming IncomingMessage
		if err := json.Unmarshal(msg, &incoming); err != nil {
			continue //Discard malformed JSON
		}

		// Save to Database
		dbMsg := models.Message{
			SenderID: c.ID,
			ChatType: incoming.ChatType,
			ChatID:   incoming.ChatID,
			Content:  incoming.Content,
			MediaURL: incoming.MediaURL,
		}
		config.DB.Create(&dbMsg) //Persist to Postgres

		// Broadcast to other users
		dbMsg.SenderID = c.ID
		outgoingJSON, _ := json.Marshal(dbMsg)

		h.Broadcast <- &Payload{
			SenderID: c.ID,
			ChatType: incoming.ChatType,
			ChatID:   incoming.ChatID,
			Content:  outgoingJSON,
		}
	}
}

func (c *Client) WritePump() {
	ticker := time.NewTicker(54 * time.Second) // Ping interval
	defer func() {
		ticker.Stop()
		c.Conn.Close()
	}()

	for {
		select {
		case message, ok := <-c.Send:
			if !ok {
				// The hub closed the channel (user disconnected)
				c.Conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}
			// Actually write the message to the websocket connection
			if err := c.Conn.WriteMessage(websocket.TextMessage, message); err != nil {
				return
			}

		case <-ticker.C:
			//Send a ping to keep the connection alive through proxies/load balancers
			if err := c.Conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

// Force Disconnect finds a user by ID and forcefully closes their WebSocket connections
func (h *Hub) ForceDisconnect(userID uint) {
	if client, ok := h.Clients[userID]; ok {
		h.Unregister <- client
	}
}

func (h *Hub) LeaveRoom(userID, roomID uint) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if members, ok := h.Rooms[roomID]; ok {
		delete(members, userID)
	}
}

// CreateRoom initializes an empty room in the live routing map
func (h *Hub) CreateRoom(roomID uint) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if _, exists := h.Rooms[roomID]; !exists {
		h.Rooms[roomID] = make(map[uint]bool)
	}
}
