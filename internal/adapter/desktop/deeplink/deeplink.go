// Package deeplink recibe los enlaces «dconnector://» (docs/15-CONECTAR-POR-ENLACE.md). Aquí solo se
// reconocen y se guardan hasta que la interfaz los pide: leerlos y pedir la confirmación es cosa de ella.
// El enlace puede llevar el token del destino, así que nunca se escribe en los registros.
package deeplink

import (
	"strings"
	"sync"
)

// Scheme es el esquema que dConnector registra en el sistema.
const Scheme = "dconnector"

// MaxLength: tope de longitud de un enlace; uno más largo se descarta.
const MaxLength = 8192

// Find devuelve el primer argumento que es un enlace dconnector: (vacío si no hay ninguno).
func Find(args []string) string {
	for _, a := range args {
		if len(a) > len(Scheme) && len(a) <= MaxLength && strings.EqualFold(a[:len(Scheme)+1], Scheme+":") {
			return a
		}
	}
	return ""
}

// Inbox guarda el último enlace recibido hasta que la interfaz lo toma.
type Inbox struct {
	mu   sync.Mutex
	link string
}

// Put guarda el enlace (uno vacío no borra el pendiente) y dice si había algo que guardar.
func (i *Inbox) Put(link string) bool {
	if link == "" {
		return false
	}
	i.mu.Lock()
	defer i.mu.Unlock()
	i.link = link
	return true
}

// Take devuelve el enlace pendiente y lo olvida.
func (i *Inbox) Take() string {
	i.mu.Lock()
	defer i.mu.Unlock()
	link := i.link
	i.link = ""
	return link
}
