package main

import (
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"strconv"
	"time"

	"gorm.io/gorm"
)

const DomainCost = 200
const DomainRenewCost = 300

func renewDomain(w http.ResponseWriter, r *http.Request) {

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

	if user.Status != "OK" {
		w.WriteHeader(403)
		io.WriteString(w, "user is blocked")
		return
	}

	if user.Balance < DomainRenewCost {
		w.WriteHeader(403)
		io.WriteString(w, "not enough credits")
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := ChangeDomain{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	domain := Domain{}
	res := db.Where("domain = ?", payload.Domain).First(&domain)

	if res.Error != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusNotFound)
			return
		}

		w.WriteHeader(http.StatusInternalServerError)
	}

	if domain.Owner != user.ID {
		w.WriteHeader(403)
		return
	}

	if getDayDuration(domain.UpdatedAt, time.Now()) > 60 {
		w.WriteHeader(403)
		io.WriteString(w, "Renew available only 60 day before")
		return
	}

	err = db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&user).
			Update("balance", gorm.Expr("balance - ?", DomainRenewCost)).
			Error; err != nil {
			return err
		}

		domain.UpdatedAt = time.Now()

		if err := tx.Save(&domain).Error; err != nil {
			return err
		}
		return nil
	})

	if err != nil {
		w.WriteHeader(500)
		io.WriteString(w, err.Error())
	}
}

func deleteDomain(w http.ResponseWriter, r *http.Request) {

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

	if user.Status != "OK" {
		w.WriteHeader(403)
		io.WriteString(w, "user is blocked")
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := DomainAction{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	domain := Domain{}
	res := db.Where("domain = ?", payload.Domain).First(&domain)

	if res.Error != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusNotFound)
			return
		}

		w.WriteHeader(http.StatusInternalServerError)
	}

	if domain.Owner != user.ID {
		w.WriteHeader(403)
		return
	}

	err = db.Transaction(func(tx *gorm.DB) error {
		// удалить домен

		if err := tx.Unscoped().Where("domain = ?", domain.Domain).Delete(&domain).Error; err != nil {
			return err
		}
		return nil
	})

	if err != nil {
		w.WriteHeader(500)
		io.WriteString(w, err.Error())
	}
}

func registerDomain(w http.ResponseWriter, r *http.Request) {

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

	if user.Status != "OK" {
		w.WriteHeader(403)
		io.WriteString(w, "user is blocked")
		return
	}

	if user.Balance < DomainCost {
		w.WriteHeader(403)
		io.WriteString(w, "not enough credits")
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := ChangeDomain{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	err = db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&user).
			Update("balance", gorm.Expr("balance - ?", DomainCost)).
			Error; err != nil {
			return err
		}

		domain := Domain{
			Domain:    payload.Domain,
			Ns1:       payload.Ns1,
			Ns2:       payload.Ns2,
			Owner:     user.ID,
			CreatedAt: time.Now(),
			UpdatedAt: time.Now(),
		}

		if err := tx.Create(&domain).Error; err != nil {
			return err
		}
		return nil
	})

	if err != nil {
		w.WriteHeader(500)
		io.WriteString(w, err.Error())
	}
}

func updateDomain(w http.ResponseWriter, r *http.Request) {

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

	if user.Status != "OK" {
		w.WriteHeader(403)
		io.WriteString(w, "user is blocked")
		return
	}

	if user.Balance < DomainCost {
		w.WriteHeader(403)
		io.WriteString(w, "not enough credits")
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := ChangeDomain{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	domain := Domain{}

	res := db.Where("domain = ?", payload.Domain).First(&domain)

	if res.Error != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusNotFound)
			return
		}

		w.WriteHeader(http.StatusInternalServerError)
	}

	if domain.Owner != user.ID {
		w.WriteHeader(403)
		return
	}

	err = db.Transaction(func(tx *gorm.DB) error {

		/*
			change real NS
		*/

		if err := tx.Model(&Domain{}).Where("domain = ?", payload.Domain).Updates(
			map[string]interface{}{
				"ns1": payload.Ns1,
				"ns2": payload.Ns2,
			}).Error; err != nil {
			return err
		}
		return nil
	})

	if err != nil {
		w.WriteHeader(500)
		io.WriteString(w, err.Error())
	}
}

func checkDomain(w http.ResponseWriter, r *http.Request) {
	domain := r.URL.Query().Get("domain")

	dmn := Domain{}
	res := db.Where("domain = ?", domain).First(&dmn)

	if res.Error != nil {
		if errors.Is(res.Error, gorm.ErrRecordNotFound) {

			w.WriteHeader(200)
			io.WriteString(w, "204")
		} else {
			w.WriteHeader(500)
			io.WriteString(w, "Ошибка бащы данных")
		}
		return
	}

	w.WriteHeader(200)
	io.WriteString(w, "200")
}

func getUserDomains(w http.ResponseWriter, r *http.Request) {
	usermail := getSignedCookie(r, w)
	user, err := get_user(usermail)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}

		w.WriteHeader(http.StatusInternalServerError)

	}

	if user.Status != "OK" {
		w.WriteHeader(403)
		io.WriteString(w, "user is blocked")
		return
	}

	offset := func() int {
		v := r.URL.Query().Get("page")
		vi, err := strconv.Atoi(v)
		if err != nil {
			return 0
		}
		return vi
	}()

	domains := []Domain{}
	res := db.Where("owner = ?", user.ID).Limit(12).Offset((offset - 1) * 12).Find(&domains)

	if res.Error != nil {
		if errors.Is(res.Error, gorm.ErrRecordNotFound) {
			w.WriteHeader(204)
		} else {
			w.WriteHeader(500)
		}
		return
	}

	b, err := json.Marshal(domains)
	if err != nil {
		w.WriteHeader(500)
		return
	}
	w.Header().Set("Content-Type", "application/json")

	_, err = w.Write(b)

	if err != nil {
		log.Println(err)
	}

}

func getDayDuration(start time.Time, end time.Time) int {

	start = truncateDate(start)
	end = truncateDate(end)

	return int(end.Sub(start).Hours() / 24)

}

func truncateDate(t time.Time) time.Time {
	y, m, d := t.Date()
	return time.Date(y, m, d, 0, 0, 0, 0, t.Location())
}
