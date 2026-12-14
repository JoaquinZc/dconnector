//go:build windows

package deeplink

import "testing"

func TestCommandCortaLasBanderas(t *testing.T) {
	if got, want := command(`C:\x y\dConnector.exe`), `"C:\x y\dConnector.exe" -- "%1"`; got != want {
		t.Fatalf("command = %s, quería %s", got, want)
	}
}
