package main

import (
	"time"

	"gorm.io/gorm"
)

type Email struct {
	Email string `json:"email"`
}

type Register struct {
	Email    string `json:"email"`
	Name     string `json:"username"`
	Password string `json:"password"`
	Code     string `json:"code"`
}

type Login struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type User struct {
	gorm.Model
	ID        string    `gorm:"primaryKey"`
	Name      string    `gorm:"not null"`
	Email     string    `gorm:"unique;not null"`
	Password  []byte    `gorm:"not null"`
	Role      string    `gorm:"not null"`
	CreatedAt time.Time `gorm:"not null"`
	Status    string    `gorm:"not null"`
	Balance   int       `gorm:"not null"`
}

type UserInfo struct {
	ID        string    `json:"id"`
	Username  string    `json:"username"`
	Email     string    `json:"email"`
	Role      string    `json:"role"`
	CreatedAt time.Time `json:"createdAt"`
	Status    string    `json:"status"`
	Balance   int       `json:"balance"`
}

type ChangeUserStatus struct {
	NewStatus string `json:"newstatus"`
	Email     string `json:"email"`
}

type ChangePassword struct {
	CurrentPassword string `json:"currentPassword"`
	NewPassword     string `json:"newPassword"`
}

type ResetPassword struct {
	Email string `json:"email"`
	Code  string `json:"code"`

	NewPassword string `json:"newPassword"`
}

type GetUser struct {
	Type  string `json:"type"`
	Query string `json:"query"`
}

type Article struct {
	Date    time.Time `gorm:"not null" json:"date"`
	UUID    string    `gorm:"not null" json:"id"`
	Content string    `gorm:"not null" json:"content"`
}

type CreateArticle struct {
	Content string `json:"content"`
}

type DeleteArticle struct {
	UUID string `json:"id"`
}

type UpdateArticle struct {
	UUID    string `json:"id"`
	Content string `json:"content"`
}

type Domain struct {
	Domain    string    `gorm:"not null; unique" json:"domain"`
	CreatedAt time.Time `gorm:"not null" json:"createdAt"`
	UpdatedAt time.Time `gorm:"not null"  json:"updatedAt"`
	Ns1       string    `gorm:"not null"  json:"ns1"`
	Ns2       string    `gorm:"not null"  json:"ns2"`
	Owner     string    `gorm:"not null"  json:"owner"`
}

type ChangeDomain struct {
	Domain string `json:"domain"`
	Ns1    string `json:"ns1"`
	Ns2    string `json:"ns2"`
}

type DomainAction struct {
	Domain string `json:"domain"`
}

type ServerStats struct {
	VpsCount    int64 `json:"vpsCount"`
	VcpuCount   int64 `json:"vcpuCount"`
	RamCount    int64 `json:"ramCount"`
	DiskCount   int64 `json:"diskCount"`
	UserCount   int64 `json:"userCount"`
	DomainCount int64 `json:"domainCount"`
}

type Vps struct {
	Name      string
	Owner     string    `gorm:"not null" json:"owner"`
	CreatedAt time.Time `gorm:"not null" json:"createdAt"`
	UpdatedAt time.Time `gorm:"not null" json:"updatedAt"`

	VCPU    int    `gorm:"not null" json:"vcpu"`
	RAM     int    `gorm:"not null" json:"ram"`
	Storage int    `gorm:"not null" json:"storage"`
	IP      string `gorm:"not null; unique" json:"ip"`
	OS      string `gorm:"not null" json:"os"`

	UUID   string `gorm:"not null; unique" json:"id"`
	Status string `gorm:"not null;" json:"status"`
}

type VpsPricing struct {
	VCPU    int `json:"vcpu"`
	RAM     int `json:"ram"`
	STORAGE int `json:"storage"`
	MINCOST int `json:"mincost"`
}
