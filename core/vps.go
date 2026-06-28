package main

import (
	"crypto/rand"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/netip"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)



var pricing = VpsPricing{
	VCPU:    500,
	RAM:     500,
	STORAGE: 100,
	MINCOST: 1500,
}

func calculateCost(vps Vps) int {
	if vps.RAM == 0 || vps.VCPU == 0 || vps.Storage == 0 || vps.OS == "" {
		return -1
	}
	return vps.RAM*pricing.RAM + vps.VCPU*pricing.VCPU + vps.Storage*pricing.STORAGE
}

func createVPS(w http.ResponseWriter, r *http.Request) {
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

	if user.Status != "OK" {
		w.WriteHeader(403)
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := Vps{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	cost := calculateCost(payload)
	if cost < pricing.MINCOST {
		w.WriteHeader(400)
		return
	}
	if user.Balance < cost {
		w.WriteHeader(403)
		io.WriteString(w, "У вас недостаточно средств.")
		return
	}

	err = db.Transaction(func(tx *gorm.DB) error {

		var count int64
		res := tx.Model(&Vps{}).Count(&count)

		if res.Error != nil {
			return res.Error
		}

		ipv6, err := generateIpv6("1::1/64", uint32(count)) //сгенерировать реальный ip

		if err != nil {
			return err
		}
		// Создать реальную VM

		name := payload.Name
		if name == "" {
			name = payload.UUID
		}

		vps := Vps{

			Name:    name,
			VCPU:    payload.VCPU,
			RAM:     payload.RAM,
			Storage: payload.Storage,
			OS:      payload.OS,

			IP: ipv6,

			Status: "PENDING",
			UUID:   uuid.New().String(),

			Owner:     user.ID,
			CreatedAt: time.Now(),
			UpdatedAt: time.Now(),
		}

		res = db.Model(&user).Where("email = ?", user.Email).Update("balance", user.Balance-cost)
		if res.Error != nil {
			return res.Error
		}

		res = db.Create(vps)

		if res.Error != nil {
			return res.Error
		}

		return nil
	})

	if err != nil {
		w.WriteHeader(500)
		io.WriteString(w, "Ошибка при создании VM")
		log.Println(err)
		return
	}

}

func deleteVPS(w http.ResponseWriter, r *http.Request) {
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

	if user.Status != "OK" {
		w.WriteHeader(403)
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := Vps{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	var vps = Vps{}
	res := db.Where("uuid = ?", payload.UUID).First(&vps)

	if res.Error != nil {
		if errors.Is(res.Error, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusBadRequest)
			return
		}

		w.WriteHeader(http.StatusInternalServerError)
		return
	}

	if vps.Owner != user.ID {
		w.WriteHeader(403)
		return
	}

	vps.Status = "DELETING"

	res = db.Save(vps)
	if res.Error != nil {

		w.WriteHeader(http.StatusInternalServerError)
		return
	}

	// request real deletrinh

}

func stopOrStartVPS(w http.ResponseWriter, r *http.Request) {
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

	if user.Status != "OK" {
		w.WriteHeader(403)
		return
	}

	b, e := io.ReadAll(r.Body)

	if e != nil {
		w.WriteHeader(500)
		return
	}
	payload := Vps{}
	err = json.Unmarshal(b, &payload)
	if err != nil {
		w.WriteHeader(500)
		return
	}

	status := r.URL.Query().Get("type")
	if status != "stop" && status != "start" {
		w.WriteHeader(400)
		return
	}

	var vps = Vps{}
	res := db.Where("uuid = ?", payload.UUID).First(&vps)

	if res.Error != nil {
		if errors.Is(res.Error, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusBadRequest)
			return
		}

		w.WriteHeader(http.StatusInternalServerError)
		return
	}

	if vps.Owner != user.ID {
		w.WriteHeader(403)
		return
	}
	if status == "stop" {
		vps.Status = "STOP"

		//ЗАПРОСИТЬ РЕАЛЬНУЮ ОСТАНОВКУ
	} else {
		vps.Status = "OK"
		//запросить запуск
	}

	res = db.Save(vps)
	if res.Error != nil {

		w.WriteHeader(http.StatusInternalServerError)
		return
	}

}

func getPricing(w http.ResponseWriter, r *http.Request) {
	b, err := json.Marshal(pricing)
	if err != nil {
		w.WriteHeader(500)
		log.Println(err)
	}
	w.Write(b)
}

func getUserVps(w http.ResponseWriter, r *http.Request) {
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

	if user.Status != "OK" {
		w.WriteHeader(403)
		return
	}

	vpsList := []Vps{}

	res := db.Where("owner = ?", user.ID).Find(&vpsList)

	if res.Error != nil {
		if errors.Is(res.Error, gorm.ErrRecordNotFound) {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		w.WriteHeader(500)
		log.Println(res.Error)
		return
	}

	b, err := json.Marshal(vpsList)

	if err != nil {
		w.WriteHeader(500)
		return
	}
	w.Write(b)
}

func generateIpv6(subnetStr string, count uint32) (string, error) {
	prefix, err := netip.ParsePrefix(subnetStr)
	if err != nil {
		return "", fmt.Errorf("invalid subnet: %w", err)
	}

	ipBytes := prefix.Addr().As16()

	_, err = rand.Read(ipBytes[8:12])
	if err != nil {
		return "", fmt.Errorf("rand read error: %w", err)
	}

	binary.BigEndian.PutUint32(ipBytes[12:16], count)

	resultIP := netip.AddrFrom16(ipBytes)

	return resultIP.String(), nil
}
