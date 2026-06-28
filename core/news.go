package main

import (
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

func getNews(w http.ResponseWriter, r *http.Request) {

	articles := []Article{}

	db.Order("date desc").Find(&articles)

	if db.Error != nil {
		if errors.Is(db.Error, gorm.ErrRecordNotFound) {
			w.WriteHeader(200)
			return
		} else {
			w.WriteHeader(500)
			return
		}
	}

	res, err := json.Marshal(articles)

	if err != nil {
		w.WriteHeader(500)
	}

	_, err = w.Write(res)

	if err != nil {
		log.Println(err)
	}

}

func createNewHandle(w http.ResponseWriter, r *http.Request) {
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
	payload := CreateArticle{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	article := Article{UUID: uuid.New().String(), Date: time.Now(), Content: payload.Content}
	res := db.Create(article)

	if res.Error != nil {
		w.WriteHeader(500)
		return
	}
}

func updateNewHandle(w http.ResponseWriter, r *http.Request) {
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
		io.WriteString(w, err.Error())

	}

	if user.Role != "ADMIN" || user.Status != "OK" {
		w.WriteHeader(403)
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		io.WriteString(w, e.Error())

		return
	}
	payload := UpdateArticle{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		io.WriteString(w, err.Error())
		return
	}

	article := Article{UUID: payload.UUID, Date: time.Now(), Content: payload.Content}

	res := db.Where("UUID=?", article.UUID).Save(article)

	if res.Error != nil {
		w.WriteHeader(500)
		io.WriteString(w, res.Error.Error())

		return
	}
}

func deleteNewHandle(w http.ResponseWriter, r *http.Request) {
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
	payload := DeleteArticle{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	res := db.Where("UUID = ?", payload.UUID).Delete(Article{})

	if res.Error != nil {
		w.WriteHeader(500)
		return
	}
}
