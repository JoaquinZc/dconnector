# dConnector 0.4.0 · notas de la versión

**Conectar un destino con un clic**: un enlace `dconnector://conectar?…` abre dConnector con la conexión ya preparada; basta con pulsar **Aceptar**.

## Qué cambia

- Al abrir el enlace se ve el dominio del servidor y un resumen del alcance (cuentas, canales, contactos, eventos, grupos y tus mensajes). Por defecto es «todo»; **Cambiar** despliega el detalle para ajustarlo antes de aceptar.
- Si ya hay un destino con la misma dirección, se actualiza en vez de duplicarse.
- Sin «Aceptar» no se crea ni se envía nada.
- El instalador y la versión portable registran el esquema `dconnector://` para el usuario actual, sin administrador.

El formato del enlace y todos sus parámetros están en [`15-CONECTAR-POR-ENLACE.md`](15-CONECTAR-POR-ENLACE.md). El servidor de dConnector no cambia: basta con actualizar la aplicación de escritorio.

## Actualizar

Abre **Ajustes → Actualizaciones**, pulsa **Buscar actualizaciones** y luego «Actualizar a 0.4.0». Tus datos no se tocan.

## Límites conocidos

Los mismos de las versiones anteriores: el escritorio no está firmado (SmartScreen o Smart App Control pueden bloquearlo) y no hay versión de 32 bits. Detalles en el [README](../README.md).
