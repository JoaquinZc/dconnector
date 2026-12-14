package deeplink

import (
	"strings"
	"testing"
)

func TestFind(t *testing.T) {
	link := "dconnector://conectar?url=wss%3A%2F%2Fa.example%2Fws"
	for name, c := range map[string]struct {
		args []string
		want string
	}{
		"como lo abre Windows": {[]string{"--", link}, link},
		"segunda instancia":    {[]string{`C:\dConnector.exe`, "--", link}, link},
		"mayúsculas":           {[]string{"DConnector://conectar"}, "DConnector://conectar"},
		"sin enlace":           {[]string{"--minimized"}, ""},
		"solo el esquema":      {[]string{"dconnector"}, ""},
		"otro esquema":         {[]string{"https://dconnector.example"}, ""},
		"demasiado largo":      {[]string{"dconnector://" + strings.Repeat("a", MaxLength)}, ""},
	} {
		if got := Find(c.args); got != c.want {
			t.Errorf("%s: Find = %q, quería %q", name, got, c.want)
		}
	}
}

func TestInbox(t *testing.T) {
	var in Inbox
	if in.Put("") || in.Take() != "" {
		t.Fatal("vacío no se guarda")
	}
	in.Put("dconnector://a")
	in.Put("dconnector://b")
	in.Put("")
	if got := in.Take(); got != "dconnector://b" {
		t.Fatalf("Take = %q", got)
	}
	if in.Take() != "" {
		t.Fatal("Take debe olvidar el enlace")
	}
}
