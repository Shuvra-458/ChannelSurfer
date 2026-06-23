package handlers

import (
	"net/http"
	"strconv"

	"ChannelSurfer/internal/config"
	"ChannelSurfer/internal/hub"
	"ChannelSurfer/internal/models"

	"github.com/gin-gonic/gin"
)

// ListRooms returns all public rooms a user can join
func ListRooms(c *gin.Context) {
	var rooms []models.Room
	// Only show public rooms for now
	config.DB.Where("is_private = ?", false).Find(&rooms)
	c.JSON(http.StatusOK, rooms)
}

// JoinRoom adds the user to the DB and dynamically to the live WebSocket Hub
func JoinRoom(h *hub.Hub) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.GetUint("user_id")
		roomIDStr := c.Param("id")
		roomID, err := strconv.Atoi(roomIDStr)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid room ID"})
			return
		}

		// 1. Verify the room exists
		var room models.Room
		if config.DB.First(&room, roomID).RowsAffected == 0 {
			c.JSON(http.StatusNotFound, gin.H{"error": "Room not found"})
			return
		}

		// 2. Check if user is already in the room
		var count int64
		config.DB.Table("room_members").Where("room_id = ? AND user_id = ?", roomID, userID).Count(&count)
		if count > 0 {
			c.JSON(http.StatusConflict, gin.H{"error": "Already a member of this room"})
			return
		}

		// 3. Add to Database
		config.DB.Exec("INSERT INTO room_members (room_id, user_id) VALUES (?, ?)", roomID, userID)

		// 4. DYNAMIC ROUTING: Add to live WebSocket Hub instantly
		h.JoinRoom(userID, uint(roomID))

		c.JSON(http.StatusOK, gin.H{"message": "Successfully joined room"})
	}
}

// LeaveRoom removes the user from the DB and the live WebSocket Hub
func LeaveRoom(h *hub.Hub) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.GetUint("user_id")
		roomID, err := strconv.Atoi(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid room ID"})
			return
		}

		// Remove from Database
		config.DB.Exec("DELETE FROM room_members WHERE room_id = ? AND user_id = ?", roomID, userID)

		// Remove from live WebSocket routing
		h.LeaveRoom(userID, uint(roomID))

		c.JSON(http.StatusOK, gin.H{"message": "Successfully left room"})
	}
}

// CreateRoomRequest
type CreateRoomRequest struct {
	Name string `json:"name" binding:"required,gte=3"`
}

// CreateRoom allows a user to create a new public chat room
func CreateRoom(h *hub.Hub) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.GetUint("user_id")

		// validate the incoming JSON
		var req CreateRoomRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Room name is required (minimum 3 characters)"})
			return
		}

		// Create the room in the database
		newRoom := models.Room{
			Name:      req.Name,
			IsPrivate: false,
		}

		if err := config.DB.Create(&newRoom).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create room"})
			return
		}

		// Initialize the room in the live WebSocket Hub
		h.CreateRoom(newRoom.ID)

		// Automatically add the creator to the room
		config.DB.Exec("INSERT INTO room_members (room_id, user_id) VALUES (?, ?)", newRoom.ID, userID)
		h.JoinRoom(userID, newRoom.ID)

		// Return the newly created room details
		c.JSON(http.StatusCreated, gin.H{"message": "Room created successfully", "room": newRoom})
	}
}
