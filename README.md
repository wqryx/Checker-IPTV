# IPTV Xtream Checker

App web estática para validar configuraciones IPTV con formato Xtream y comprobar URLs directamente.

## Modo 1: Validación JSON

Pega configuraciones IPTV con formato Xtream como:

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

La app valida los campos, genera URLs típicas de Xtream/XUI y comprueba el acceso desde un backend local:

- `player_api.php`
- `get.php` para M3U
- `xmltv.php` para EPG

## Modo 2: Comprobador de URLs

Pega URLs directamente (una por línea) para comprobar su acceso sin necesidad de formato JSON.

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

**Para modo JSON:** Pega el JSON, pulsa `Validar` y después `Comprobar` en `API player_api`.

**Para modo URLs:** Pega las URLs (una por línea), pulsa `Comprobar URLs` y luego `Comprobar` en cada URL individual.

## Nota

Esta herramienta valida el formato y genera enlaces para uso legítimo con servicios propios o autorizados.
