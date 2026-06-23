package handlers

import (
	"fmt"
	"net/http"

	"ChannelSurfer/internal/config"
	"ChannelSurfer/internal/hub"
	"ChannelSurfer/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin:     func(r *http.Request) bool { return true },
}

func HandleWebSocket(h *hub.Hub) gin.HandlerFunc {
	return func(c *gin.Context) {
		conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
		if err != nil {
			return
		}

		userID := c.GetUint("user_id")
		username, _ := c.Get("username")

		client := &hub.Client{
			ID:       userID,
			Username: fmt.Sprint(username),
			Conn:     conn,
			Send:     make(chan []byte, 256),
		}

		h.Register <- client

		// Load user's group chats into the Hub's memory for routing
		var rooms []models.Room
		config.DB.Preload("Members").
			Where("id IN (SELECT room_id FROM room_members WHERE user_id = ?)", userID).
			Find(&rooms)

		for _, room := range rooms {
			h.JoinRoom(userID, room.ID)
		}

		go client.WritePump()
		go client.ReadPump(h)

	}
}
