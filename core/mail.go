package main

import (
	"context"
	"fmt"
	"os"
	"time"

	"bytes"
	"html/template"
	"math/rand"

	"github.com/redis/go-redis/v9"
	"github.com/wneessen/go-mail"
)

var rdb *redis.Client

type Mail struct {
	From string

	Username string
	Password string
	SMTP     string
}

var mail_conf Mail
var ctx = context.Background()

var tmpl = template.Must(template.ParseFiles("templates/recovery.html"))

func init_redis() {
	rdb = redis.NewClient(&redis.Options{
		Addr: "127.0.0.1:6379",
	})
}

func init_mail() {

	mail_conf = Mail{
		Username: os.Getenv("USER"),
		From:     os.Getenv("FROM"),
		Password: os.Getenv("PASSWORD"),
		SMTP:     os.Getenv("SMTP"),
	}

}

func validate_code(address string, code string) bool {

	rcode := rdb.Get(ctx, "verify:"+address)
	fmt.Println(rcode.Val())
	return rcode.Val() == code
}

func send_confirm(address string) error {

	code := fmt.Sprintf("%06d", rand.Intn(999999))

	rdb.Set(ctx, "verify:"+address, code, time.Minute*5)

	var tpl bytes.Buffer

	tmpl.Execute(&tpl, code)

	from := mail_conf.From
	host := mail_conf.SMTP
	username := mail_conf.Username
	password := mail_conf.Password

	message := mail.NewMsg()
	if err := message.From(from); err != nil {
		return fmt.Errorf("failed to set From address: %s", err)
	}
	if err := message.To(address); err != nil {
		return fmt.Errorf("failed to set To address: %s", err)
	}

	message.Subject("Email confirmation")
	message.SetBodyString(mail.TypeTextHTML, tpl.String())

	client, err := mail.NewClient(host,

		mail.WithSMTPAuth(mail.SMTPAuthPlain),
		mail.WithUsername(username),
		mail.WithPassword(password),
		mail.WithTimeout(time.Duration(10)*time.Second),
	)

	if err != nil {
		return fmt.Errorf("failed to create mail client: %s", err)
	}
	if err := client.DialAndSend(message); err != nil {
		return fmt.Errorf("failed to send mail: %s", err)
	}
	return nil
}
