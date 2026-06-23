package handlers

import (
	"context"
	"fmt"
	"net/http"
	"time"

	"ChannelSurfer/internal/config"
	"ChannelSurfer/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/minio/minio-go/v7"
	"golang.org/x/crypto/bcrypt"
)

// Returns the Current User's Profile
func GetProfile(c *gin.Context) {
	userID := c.GetUint("user_id")

	var user models.User
	if err := config.DB.First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User Not Found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"id":          user.ID,
		"username":    user.Username,
		"profile_pic": user.ProfilePic,
		"created_at":  user.CreatedAt,
	})
}

// UpdateProfile updates the user's profile
func UpdateProfile(c *gin.Context) {
	userID := c.GetUint("user_id")

	var body struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}

	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var user models.User
	if err := config.DB.First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User Not Found"})
		return
	}

	// Update pssword if provided
	if body.Username != "" {
		hash, err := bcrypt.GenerateFromPassword([]byte(body.Password), bcrypt.DefaultCost)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
			return
		}
		user.PasswordHash = string(hash)
	}

	if err := config.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update profile"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Profile Updated Successfully",
		"user": gin.H{
			"id":          user.ID,
			"username":    user.Username,
			"profile_pic": user.ProfilePic,
			"created_at":  user.CreatedAt,
		},
	})
}

// Handles Profile picture uploads
func UploadProfilePicture(c *gin.Context) {
	userID := c.GetUint("user_id")

	// Get file from request
	file, header, err := c.Request.FormFile("profile_pic")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No file provided"})
		return
	}
	defer file.Close()

	// Validate file type
	contentType := header.Header.Get("Content-Type")
	if contentType != "image/jpeg" && contentType != "image/png" && contentType != "image/png" && contentType != "image/gif" && contentType != "image/webp" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid fild type. Only PEG, PNG, GIF and WEBP are allowed."})
		return
	}

	// Validate file size (max 5 MB)
	if header.Size > 5*1024*1024 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "File too large. Maximum size is 5 MB"})
		return
	}

	// Generate Unique filename
	objectName := fmt.Sprintf("profile_pic/%d-%s", userID, header.Filename)

	// Upload to MinIO
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	_, err = config.MinioClient.PutObject(ctx, "chat-media", objectName, file, header.Size,
		minio.PutObjectOptions{ContentType: contentType})

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to upload profile picture"})
		return
	}

	// Generate URL
	url := fmt.Sprintf("http://localhost:9000/chat-media/%s", objectName)

	// Update the user's profile picture in database
	var user models.User
	if err := config.DB.First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	// Delete old picture if exists
	if user.ProfilePic != "" {
		oldObjectName := user.ProfilePic
		config.MinioClient.RemoveObject(context.Background(), "chat-media", oldObjectName, minio.RemoveObjectOptions{})
	}

	user.ProfilePic = objectName
	config.DB.Save(&user)

	c.JSON(http.StatusOK, gin.H{
		"message": "Profile picture uploaded succesfully",
		"url":     url,
		"object":  objectName,
	})
}

// Returns the user's profile picture URL
func GetProfilePicture(c *gin.Context) {
	userID := c.GetUint("user_id")

	var user models.User
	if err := config.DB.First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	if user.ProfilePic == "" {
		c.JSON(http.StatusOK, gin.H{"url": ""})
		return
	}

	url := fmt.Sprintf("http://localhost:9000/chat-media/%s", user.ProfilePic)
	c.JSON(http.StatusOK, gin.H{"url": url})
}
