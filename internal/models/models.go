package models

import "time"

type User struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Username     string    `gorm:"uniqueIndex;size:50" json:"username"`
	PasswordHash string    `gorm:"size:255" json:"-"`
	ProfilePic   string    `gorm:"size:255" json:"profile_pic"`
	CreatedAt    time.Time `json:"created_at"`
}

type Room struct {
	ID        uint   `gorm:"primaryKey" json:"id"`
	Name      string `gorm:"size:100" json:"name"`
	IsPrivate bool   `gorm:"default:false" json:"is_private"`
	Members   []User `gorm:"many2many:room_members;" json:"members"`
}

type Message struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	SenderID  uint      `json:"sender_id"`
	ChatType  string    `json:"chat_type"`
	ChatID    uint      `json:"chat_id"`
	Content   string    `json:"content"`
	MediaURL  string    `json:"media_url" gorm:"type:text"`
	CreatedAt time.Time `json:"created_at"`
}
