# 15 · Conectar un destino con un enlace (`dconnector://`)

Desde dConnector **0.4.0**. Un servidor o su panel web publica un enlace; al abrirlo, dConnector muestra a qué servidor se va a conectar y, con un clic en **Aceptar**, crea el destino. Sin ese clic no se crea ni se envía nada. «Cambiar» despliega el detalle para ajustar cuentas, canales, contactos, eventos y opciones antes de aceptar.

## Formato

```
dconnector://conectar?url=<wss>&token=<token>&nombre=<nombre>&…
```

Cada valor va codificado como componente de URL (en JavaScript, `encodeURIComponent` o `URLSearchParams`). El enlace entero admite hasta 8192 caracteres.

## Parámetros

Solo `url` es obligatorio. Los sí/no admiten `si`, `no`, `1`, `0`, `true`, `false`. Las listas van separadas por comas (o repitiendo el parámetro).

| Parámetro | Campo del destino | Valores | Si no viene |
| --- | --- | --- | --- |
| `v` | versión del enlace | `1` | `1` |
| `url` | Dirección | `wss://…`; `ws://` solo con `localhost`, `127.0.0.1` o `[::1]`; sin usuario ni clave | obligatorio |
| `token` | Token (dConnector lo envía como `Authorization: Bearer`) | texto | se genera uno al azar, que el servidor no conocerá |
| `nombre` | Nombre | hasta 100 caracteres | el dominio de `url` |
| `activo` | Activo | sí/no | sí |
| `comandos` | Permitir comandos (el servidor puede enviar mensajes) | sí/no | no |
| `mios` | Incluir los míos | sí/no | no |
| `grupos` | Incluir grupos | sí/no | no |
| `cuentas` | Cuentas | nombres o ids de las cuentas en ese dConnector, o `todas` | todas |
| `canales` | Canales | `whatsapp`, `telegram`, `messenger`, `instagram`, o `todos` | todos |
| `eventos` | Eventos | `account.state`, `account.capabilities`, `chat.updated`, `message.received`, `message.sent`, `message.updated`, `reaction`, `receipt`, `person.updated`, `status.posted`, `status.viewed`, o `todos` | todos |
| `listas` | Contactos: solo estas listas | nombres o ids de listas de contactos, o `todas` (todos los contactos) | todos los contactos |
| `excluir` | Contactos: excluir estas listas | nombres o ids de listas | ninguna |

Un parámetro desconocido, repetido (salvo las listas) o con un valor no admitido invalida el enlace y dConnector explica por qué.

Las cuentas y las listas son de cada instalación: un servidor normalmente no las conoce, así que lo habitual es no enviar `cuentas`, `listas` ni `excluir` y dejar que la persona elija con «Cambiar». Si el enlace pide una que no existe, la confirmación lo avisa. Un nombre con comas no se puede pedir por nombre.

## Ejemplo

```
dconnector://conectar?url=wss%3A%2F%2Fbot.example.com%2Fdconnector&token=4f8a…&nombre=Mi%20bot&comandos=si&mios=si
```

```js
const q = new URLSearchParams({ url: "wss://bot.example.com/dconnector", token, nombre: "Mi bot", comandos: "si", mios: "si" });
const enlace = `dconnector://conectar?${q}`;
```

## Si ya existe

Si hay un destino con la misma `url`, no se duplica: se actualiza. Lo que el enlace no trae se conserva (token, cuentas, canales…), y el destino queda activo salvo `activo=no`.

## Seguridad

- **Cualquier página web puede abrir un enlace `dconnector://`.** Por eso la confirmación es obligatoria, muestra el dominio en grande y avisa si el servidor podrá escribir en tu nombre. Mientras hay una abierta, otro enlace no la reemplaza.
- El enlace puede llevar el token: quien lo tenga puede hacerse pasar por ese dConnector ante el servidor. Genéralo en el momento, no lo guardes en registros ni lo envíes por canales compartidos.
- dConnector no escribe el enlace ni el token en sus registros.
- El esquema se registra con `"dConnector.exe" -- "%1"`: el `--` impide que un enlace cuele opciones de línea de comandos.

## Instalación

El MSI registra `dconnector://` para el usuario actual, y la aplicación lo vuelve a registrar al arrancar (cubre la versión portable). Con la aplicación abierta, el enlace llega a esa misma ventana.
