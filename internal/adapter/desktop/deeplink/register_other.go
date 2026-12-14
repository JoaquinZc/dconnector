//go:build !windows

package deeplink

// Register no hace nada fuera de Windows: el escritorio solo se distribuye para Windows.
func Register(string) error { return nil }
