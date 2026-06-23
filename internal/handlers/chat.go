package handlers

import (
	"context"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"ChannelSurfer/internal/config"
	"ChannelSurfer/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/minio/minio-go/v7"
)

func UploadMedia(c *gin.Context) {
	file, header, err := c.Request.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No file provided"})
		return
	}
	defer file.Close()

	objectName := fmt.Sprintf("%d-%s", time.Now().UnixNano(), header.Filename)
	contentType := header.Header.Get("Content-Type")

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	_, err = config.MinioClient.PutObject(ctx, "chat-media", objectName, file, header.Size,
		minio.PutObjectOptions{ContentType: contentType})

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Upload Failed"})
		return
	}

	url := fmt.Sprintf("http://%s/chat-media/%s", "localhost:9000", objectName)
	c.JSON(http.StatusOK, gin.H{"url": url})
}

func GetMessages(c *gin.Context) {
	chatType := c.Query("type")
	chatID, _ := strconv.Atoi(c.Query("id"))
	userID := c.GetUint("user_id")

	var messages []models.Message

	if chatType == "private" {
		config.DB.Where(
			"(chat_type = ? AND chat_id = ? AND sender_id = ?) OR (chat_type = ? AND sender_id = ? AND chat_id = ?)",
			"private", chatID, userID, "private", chatID, userID,
		).Order("created_at asc").Find(&messages)
	} else if chatType == "group" {
		var count int64
		config.DB.Table("room_members").Where("room_id = ? AND user_id = ?", chatID, userID).Count(&count)

		if count == 0 {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Not a member"})
			return
		}
		config.DB.Where("chat_type = ? AND chat_id = ?", "group", chatID).Order("created_at asc").Find(&messages)
	}
	c.JSON(http.StatusOK, messages)
}

func SendMessage(c *gin.Context) {
	var msg models.Message
	if err := c.ShouldBindJSON(&msg); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID := c.GetUint("user_id")
	msg.SenderID = userID
	msg.CreatedAt = time.Now()

	if err := config.DB.Create(&msg).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save message"})
		return
	}

	// Load sender info for response
	var sender models.User
	config.DB.First(&sender, userID)

	response := gin.H{
		"id":              msg.ID,
		"sender_id":       msg.SenderID,
		"sender_username": sender.Username,
		"chatType":        msg.ChatType,
		"chatID":          msg.ChatID,
		"content":         msg.Content,
		"media_url":       msg.MediaURL,
		"created_at":      msg.CreatedAt,
	}

	c.JSON(http.StatusOK, response)

}
