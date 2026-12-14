//go:build windows

package deeplink

import (
	"fmt"

	"golang.org/x/sys/windows/registry"
)

const classKey = `Software\Classes\` + Scheme

// command es la orden que Windows ejecuta al abrir un enlace. El «--» es obligatorio: corta la lectura de
// banderas, así un enlace con comillas no puede colar opciones como --server-exe.
func command(exePath string) string { return `"` + exePath + `" -- "%1"` }

// Register asocia dconnector:// con este ejecutable para el usuario actual (sin administrador). El MSI
// escribe lo mismo; esto cubre la versión portable y deja el enlace apuntando a la copia que se abrió.
func Register(exePath string) error {
	values := []struct{ key, name, value string }{
		{classKey, "", "URL:dConnector"},
		{classKey, "URL Protocol", ""},
		{classKey + `\DefaultIcon`, "", `"` + exePath + `",0`},
		{classKey + `\shell\open\command`, "", command(exePath)},
	}
	for _, v := range values {
		if err := setString(v.key, v.name, v.value); err != nil {
			return fmt.Errorf("no se pudo registrar los enlaces dconnector://: %w", err)
		}
	}
	return nil
}

// setString escribe el valor solo si cambia.
func setString(path, name, value string) error {
	k, _, err := registry.CreateKey(registry.CURRENT_USER, path, registry.QUERY_VALUE|registry.SET_VALUE)
	if err != nil {
		return err
	}
	defer k.Close()
	if old, _, err := k.GetStringValue(name); err == nil && old == value {
		return nil
	}
	return k.SetStringValue(name, value)
}
