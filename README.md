# IPTV Xtream Checker

App web estática para validar configuraciones IPTV con formato Xtream como:

```json
{
  "fqdn": "infinitestyle.net",
  "port": "80",
  "username": "usuario",
  "password": "password",
  "ssl": "false",
  "type": "xtream"
}
```

## Uso

Instala dependencias y arranca el servidor local:

```bash
npm install
npm start
```

Después abre:

```text
http://localhost:8080
```

Pega el JSON, pulsa `Validar` y después `Comprobar` en `API player_api`.

La app valida los campos, genera URLs típicas de Xtream/XUI y comprueba el acceso desde un backend local:

- `player_api.php`
- `get.php` para M3U
- `xmltv.php` para EPG

## Nota

Esta herramienta valida el formato y genera enlaces para uso legítimo con servicios propios o autorizados.
