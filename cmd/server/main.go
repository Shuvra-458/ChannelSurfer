package main

import (
	"log"

	"ChannelSurfer/internal/config"
	"ChannelSurfer/internal/handlers"
	"ChannelSurfer/internal/hub"
	"ChannelSurfer/internal/middleware"

	"github.com/gin-contrib/cors"

	"github.com/gin-gonic/gin"
)

func main() {
	// Initialize Config
	config.Init()

	// Initialize WebSocket Hub
	chatHub := hub.NewHub()
	go chatHub.Run()

	// Initialize Gin Router
	r := gin.Default()

	// Add CORS Middleware
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:3000", "http://localhost:3001"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
	}))

	// Define Routes
	api := r.Group("/api")
	{
		api.POST("/register", handlers.Register)
		api.POST("/login", handlers.Login)

		// Protected REST routes
		auth := api.Group("/")
		auth.Use(middleware.AuthMiddleware(false))
		{
			auth.POST("/logout", handlers.Logout(chatHub))
			auth.POST("/upload", handlers.UploadMedia)
			auth.GET("/messages", handlers.GetMessages)
			auth.GET("/rooms", handlers.ListRooms)
			auth.POST("/rooms", handlers.CreateRoom(chatHub))
			auth.POST("/rooms/:id/join", handlers.JoinRoom(chatHub))
			auth.POST("/rooms/:id/leave", handlers.LeaveRoom(chatHub))
			auth.POST("/messages", handlers.SendMessage)

			// Profile Routes
			auth.GET("/profile", handlers.GetProfile)
			auth.PUT("/profile", handlers.UpdateProfile)
			auth.POST("/profile/picture", handlers.UploadProfilePicture)
			auth.GET("/profile/picture", handlers.GetProfilePicture)
		}
	}

	// WebSocket Route (Passing the hub instance into the handler)
	r.GET("/ws", middleware.AuthMiddleware(true), handlers.HandleWebSocket(chatHub))

	// Start Server
	log.Println("ChannelSurfer server running on :8080")
	if err := r.Run(":8080"); err != nil {
		log.Fatal("Failed to start server:", err)
	}
}
