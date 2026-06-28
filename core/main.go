package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/google/uuid"
	"github.com/gorilla/securecookie"
	"github.com/joho/godotenv"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var SECRET_KEY = make([]byte, 64)
var s = securecookie.New(SECRET_KEY, nil)

var admin_exist bool

var db *gorm.DB

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "localhost:5173")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		w.Header().Set("Access-Control-Allow-Credentials", "true")

		next.ServeHTTP(w, r)
	})
}

func setSignedCookie(w http.ResponseWriter, value string) {
	encoded, _ := s.Encode("session", value)
	cookie := &http.Cookie{Name: "session", Value: encoded, HttpOnly: true, Path: "/", SameSite: http.SameSiteLaxMode, Expires: time.Unix(time.Now().Unix()+34560000, 0)}
	http.SetCookie(w, cookie)
}

func deleteCookie(w http.ResponseWriter) {
	cookie := &http.Cookie{
		Name:     "session",
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		Expires:  time.Unix(0, 0),
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	}
	http.SetCookie(w, cookie)

}

func getSignedCookie(r *http.Request, w http.ResponseWriter) string {
	if cookie, err := r.Cookie("session"); err == nil {

		var decoded string

		if err = s.Decode("session", cookie.Value, &decoded); err == nil {

			return decoded
		} else {
			deleteCookie(w)
		}
	}
	return "none"
}

func main() {
	fmt.Println("run")
	mux := http.NewServeMux()
	err := godotenv.Load()
	if err != nil {
		panic(err)
	}

	//init_mail()
	//init_redis()
	db = init_db()

	admin_exist = _admin_exist()

	mux.HandleFunc("/api/auth/registration-code", request_confirm_code)
	mux.HandleFunc("/api/auth/password-reset-code", request_confirm_code)
	mux.HandleFunc("/api/auth/register", register)
	mux.HandleFunc("/api/auth/change-password", change_password)
	mux.HandleFunc("/api/auth/reset-password", reset_password)
	mux.HandleFunc("/api/auth/login", login)
	mux.HandleFunc("/api/auth/logout", logout)
	mux.HandleFunc("/api/auth/delete", delete_account)
	mux.HandleFunc("/api/auth/change-status", change_user_status)
	mux.HandleFunc("/api/me", get_current_user_info)
	mux.HandleFunc("/api/get-user", get_user_info)

	mux.HandleFunc("/api/news/create", createNewHandle)
	mux.HandleFunc("/api/news/update", updateNewHandle)
	mux.HandleFunc("/api/news/delete", deleteNewHandle)
	mux.HandleFunc("/api/news/", getNews)

	mux.HandleFunc("/api/domains/new", registerDomain)
	mux.HandleFunc("/api/domains/get", getUserDomains)
	mux.HandleFunc("/api/domains/renew", renewDomain)
	mux.HandleFunc("/api/domains/check", checkDomain)
	mux.HandleFunc("/api/domains/update", updateDomain)
	mux.HandleFunc("/api/domains/delete", deleteDomain)

	mux.HandleFunc("/api/vps/pricing", getPricing)
	mux.HandleFunc("/api/vps/create", createVPS)
	mux.HandleFunc("/api/vps/setstatus", stopOrStartVPS)
	mux.HandleFunc("/api/vps/delete", deleteVPS)
	mux.HandleFunc("/api/vps/get", getUserVps)

	mux.HandleFunc("/api/stats/get", get_server_status)

	http.ListenAndServe("127.0.0.1:6060", corsMiddleware(mux))
}

func _admin_exist() bool {
	var user User

	err := db.Limit(1).First(&user).Error

	if errors.Is(err, gorm.ErrRecordNotFound) {
		return false
	}
	return true
}

func get_server_status(w http.ResponseWriter, r *http.Request) {
	usermail := getSignedCookie(r, w)
	user, err := get_user(usermail)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		w.WriteHeader(http.StatusInternalServerError)
		return

	}

	if user.Role != "ADMIN" || user.Status != "OK" {
		w.WriteHeader(403)
		return
	}

	serverStats := ServerStats{}

	res := db.Model(&Vps{}).Count(&serverStats.VpsCount)
	if res.Error != nil {
		if errors.Is(res.Error, gorm.ErrRecordNotFound) {
			serverStats.VpsCount = 0

		} else {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	}

	err = db.Model(&Vps{}).Select("SUM(v_cpu)").Scan(&serverStats.VcpuCount).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			serverStats.VcpuCount = 0

		} else {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	}

	err = db.Model(&Vps{}).Select("SUM(ram)").Scan(&serverStats.RamCount).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			serverStats.RamCount = 0

		} else {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	}

	err = db.Model(&Vps{}).Select("SUM(storage)").Scan(&serverStats.DiskCount).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			serverStats.DiskCount = 0

		} else {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	}

	err = db.Model(&Domain{}).Count(&serverStats.DomainCount).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			serverStats.DomainCount = 0

		} else {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	}

	err = db.Model(&User{}).Count(&serverStats.UserCount).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			serverStats.UserCount = 0

		} else {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	}

	b, err := json.Marshal(serverStats)
	w.Header().Set("Content-Type", "application/json")
	w.Write(b)

}

func request_confirm_code(w http.ResponseWriter, r *http.Request) {

	if r.Method != "POST" {
		w.WriteHeader(405)
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	email := Email{}
	json.Unmarshal(b, &email)

	err := send_confirm(email.Email)

	if err != nil {
		w.WriteHeader(500)
		io.WriteString(w, fmt.Sprintf("%s", err))
		return
	}

	w.WriteHeader(200)

}

func register(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		w.WriteHeader(405)
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := Register{}
	err := json.Unmarshal(b, &payload)

	if err != nil {
		w.WriteHeader(500)
		return
	}
	/*
		fmt.Println(payload.Code)
		if !validate_code(payload.Email, payload.Code) {
			w.WriteHeader(400)
			io.WriteString(w, `{
				"status": 400,
				"error": "BadRequestException",
				"message": "Verification code is invalid",
				"path": null
			}`)
			return
		}
	*/
	password_hash, err := hashPassword(payload.Password)

	if err != nil {
		w.WriteHeader(500)
		return
	}

	_ID := uuid.New().String()
	user := User{
		ID:        _ID,
		Email:     payload.Email,
		Name:      payload.Name,
		Password:  password_hash,
		Role:      "USER",
		CreatedAt: time.Now(),
		Status:    "OK",
		Balance:   5000,
	}

	if admin_exist == false {
		user.Role = "ADMIN"
		admin_exist = true
	}

	res := db.Create(&user)
	if res.Error != nil {
		w.WriteHeader(500)
		return
	}

	setSignedCookie(w, payload.Email)
	w.WriteHeader(200)

}

func reset_password(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		w.WriteHeader(405)
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := ResetPassword{}
	err := json.Unmarshal(b, &payload)

	if err != nil {
		w.WriteHeader(500)
		return
	}

	if !validate_code(payload.Email, payload.Code) {
		w.WriteHeader(400)
		return
	}

	newPwd, err := hashPassword(payload.NewPassword)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	res := db.Model(&User{}).Where("email= ?", payload.Email).Update("password", newPwd)

	if res.Error != nil {
		w.WriteHeader(500)
		return
	}
}

func login(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		w.WriteHeader(405)
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := Login{}
	err := json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	qres := User{}
	res := db.Where("email= ?", payload.Email).First(&qres)
	if res.Error != nil {
		if errors.Is(res.Error, gorm.ErrRecordNotFound) {
			w.WriteHeader(400)
			io.WriteString(w, "Нет такого пользователя или пароль неверный")
			return
		}

		if res.Error != nil {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	}

	verified := checkPassword(qres.Password, payload.Password)

	if !verified {
		w.WriteHeader(400)
		io.WriteString(w, "Нет такого пользователя или пароль неверный")
		return
	}
	setSignedCookie(w, payload.Email)

	w.WriteHeader(200)

}

func logout(w http.ResponseWriter, r *http.Request) {
	deleteCookie(w)
}

func change_password(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		w.WriteHeader(405)
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := ChangePassword{}
	err := json.Unmarshal(b, &payload)

	if err != nil {
		w.WriteHeader(500)
		return
	}

	usermail := getSignedCookie(r, w)

	user := User{}
	res := db.Where("email= ?", usermail).First(&user)
	if res.Error != nil {
		if errors.Is(res.Error, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}

		if res.Error != nil {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	}

	if !checkPassword(user.Password, payload.CurrentPassword) {
		w.WriteHeader(400)
		io.WriteString(w, "Пароли не совпадают")
		return
	}
	newPwd, err := hashPassword(payload.NewPassword)
	if err != nil {
		w.WriteHeader(500)
		return
	}
	db.Model(&User{}).Where("email= ?", usermail).Update("password", newPwd)
	w.WriteHeader(200)
}

func get_current_user_info(w http.ResponseWriter, r *http.Request) {
	usermail := getSignedCookie(r, w)

	user := User{}
	res := db.Where("email= ?", usermail).First(&user)
	if res.Error != nil {
		if errors.Is(res.Error, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}

		if res.Error != nil {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	}

	userinfo := UserInfo{
		ID:        user.ID,
		Email:     user.Email,
		Username:  user.Name,
		Role:      user.Role,
		CreatedAt: user.CreatedAt,
		Status:    user.Status,
		Balance:   user.Balance,
	}

	_json, err := json.Marshal(userinfo)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	_, err = io.Writer.Write(w, _json)
	if err != nil {
		log.Println(err)
		return
	}

}

func get_user_info(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		w.WriteHeader(405)
		return
	}
	usermail := getSignedCookie(r, w)
	user, err := get_user(usermail)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		w.WriteHeader(http.StatusInternalServerError)
		return
	}

	if user.Role != "ADMIN" || user.Status != "OK" {
		w.WriteHeader(403)
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := GetUser{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}
	var qres = User{}

	if payload.Type == "email" {
		res := db.Where("email= ?", payload.Query).First(&qres)
		if res.Error != nil {
			if errors.Is(res.Error, gorm.ErrRecordNotFound) {
				w.WriteHeader(400)
				io.WriteString(w, "Нет такого пользователя или пароль неверный")
				return
			}

			if res.Error != nil {
				w.WriteHeader(http.StatusInternalServerError)
				return
			}
		}
	} else {
		w.WriteHeader(400)
		return
	}

	userinfo := UserInfo{
		ID:        qres.ID,
		Email:     qres.Email,
		Username:  qres.Name,
		Role:      qres.Role,
		CreatedAt: qres.CreatedAt,
		Status:    qres.Status,
		Balance:   qres.Balance,
	}
	w.Header().Set("Content-Type", "application/json")

	_json, err := json.Marshal(userinfo)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	_, err = io.Writer.Write(w, _json)
	if err != nil {
		log.Println(err)
		return
	}
}

func change_user_status(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		w.WriteHeader(405)
		return
	}
	usermail := getSignedCookie(r, w)
	user, err := get_user(usermail)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		w.WriteHeader(http.StatusInternalServerError)

	}

	if user.Role != "ADMIN" || user.Status != "OK" {
		w.WriteHeader(403)
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := ChangeUserStatus{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}
	var qres = User{}
	res := db.Where("email= ?", payload.Email).First(&qres)
	if res.Error != nil {
		if errors.Is(res.Error, gorm.ErrRecordNotFound) {
			w.WriteHeader(400)
			io.WriteString(w, "Нет такого пользователя или пароль неверный")
			return
		}

		if res.Error != nil {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
	}
	if qres.Role == "ADMIN" {
		w.WriteHeader(403)
		return
	}
	if payload.NewStatus == "BLOCKED" || payload.NewStatus == "OK" {
		qres.Status = payload.NewStatus
	} else {
		w.WriteHeader(400)
		return
	}

	db.Save(&qres)

	/*
		ЗАБРАТЬ ВСЕ ДОМЕНЫ, УДАЛИТЬ ВСЕ VPS
	*/
	w.WriteHeader(http.StatusAccepted)
}

func delete_account(w http.ResponseWriter, r *http.Request) {

	usermail := getSignedCookie(r, w)

	user, err := get_user(usermail)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	if user.Role == "ADMIN" {
		w.WriteHeader(403)
		return
	}

	res := db.Unscoped().Where("email= ?", usermail).Delete(&User{})
	if res.Error != nil {

		w.WriteHeader(http.StatusInternalServerError)
		return

	}
	deleteCookie(w)

}

func get_user(email string) (User, error) {

	user := User{}
	res := db.Where("email= ?", email).First(&user)
	if res.Error != nil {
		return user, res.Error
	}
	return user, nil
}

func init_db() *gorm.DB {
	dsn := fmt.Sprintf("host=localhost user=%s password=%s dbname=main port=5432 sslmode=disable", os.Getenv("DB_USER"), os.Getenv("DB_PASSWORD"))

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatalf("Db error: %v", err)
	}
	db.AutoMigrate(User{})
	db.AutoMigrate(Article{})
	db.AutoMigrate(Domain{})
	db.AutoMigrate(Vps{})

	return db
}
