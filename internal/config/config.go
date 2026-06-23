package config

import (
	"context"
	"fmt"
	"log"
	"os"
	"time"

	"ChannelSurfer/internal/models"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var (
	DB          *gorm.DB
	MinioClient *minio.Client
	JWTKey      []byte
)

func getEnv(key, fallback string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return fallback
}

func Init() {
	JWTKey = []byte(getEnv("JWT_SECRET", "ChannelSurfer_secret_key"))
	initDB()
	initMinIO()
}

func initDB() {
	dsn := fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=5432 sslmode=disable",
		getEnv("DB_HOST", "localhost"), getEnv("DB_USER", "chatuser"),
		getEnv("DB_PASSWORD", "chatpassword"), getEnv("DB_NAME", "chatdb"))

	var err error
	DB, err = gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatal("Failed to connect to DB:", err)
	}
	DB.AutoMigrate(&models.User{}, &models.Room{}, &models.Message{})
	log.Println("Database connected successfully")
}

func initMinIO() {
	endpoint := getEnv("MINIO_ENDPOINT", "localhost:9000")
	accessKey := getEnv("MINIO_ACCESS_KEY", "minioadmin")
	secretKey := getEnv("MINIO_SECRET_KEY", "minioadmin")

	var err error
	MinioClient, err = minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKey, secretKey, ""),
		Secure: false,
	})
	if err != nil {
		log.Fatal("Failed to init MinIO:", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	err = MinioClient.MakeBucket(ctx, "chat-media", minio.MakeBucketOptions{})
	if err != nil {
		exists, errBucketExists := MinioClient.BucketExists(ctx, "chat-media")
		if !(errBucketExists == nil && exists) {
			log.Fatal("Failed to create MinIO bucket:", err)
		}
	}
	log.Println("MinIO connected successfully")
}
