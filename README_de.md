# Search1API MCP Server

[![Smithery](https://img.shields.io/badge/Smithery-listed-6C5CE7)](https://smithery.ai/servers/superagents-lab/search1api-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-6C5CE7)](https://glama.ai/mcp/servers/superagents-lab/search1api-mcp)

[English](./README.md) | [中文文档](./README_zh.md) | Deutsch

Der offizielle MCP-Server für [Search1API](https://s1.dev/?utm_source=mcp) – Websuche, News, Seitenabruf, Sitemap-Erkennung und Trendthemen in einer einzigen API.

## Authentifizierung

- OAuth-fähige Clients können sich direkt mit der Remote-MCP-URL verbinden und sich anschließend im Browser anmelden und den Zugriff freigeben.
- Bestehende Integrationen können weiterhin einen API-Schlüssel aus dem [Search1API-Dashboard](https://app.s1.dev) verwenden.
- Jede MCP-Anfrage – einschließlich der Tool-Erkennung (`initialize`, `tools/list`) – erfordert Zugangsdaten. Nicht authentifizierte Anfragen lösen die OAuth-Aufforderung aus, über die Clients die Anmeldung starten. Eine Vorabprüfung vor der Verbindung übernimmt stattdessen die statische [Server Card](https://mcp.search1api.com/.well-known/mcp/server-card.json).

## Schnellstart (Remote-MCP)

Keine Installation erforderlich. Konfigurieren Sie Ihren MCP-Client mit der Remote-URL. Verwenden Sie OAuth, wenn der Client es unterstützt, oder geben Sie einen API-Schlüssel an.

### Authentifizierung

Es werden drei Methoden unterstützt – verwenden Sie die, die Ihr Client unterstützt:

| Methode | Format |
|--------|--------|
| OAuth 2.1 | Mit `https://mcp.search1api.com/mcp` ohne Schlüssel verbinden und dem Anmeldeablauf des Clients folgen |
| Authorization-Header | `Authorization: Bearer YOUR_SEARCH1API_KEY` |
| URL-Abfrageparameter (veraltet) | `https://mcp.search1api.com/mcp?apiKey=YOUR_SEARCH1API_KEY` |

Bevorzugen Sie OAuth oder den Authorization-Header. Zugangsdaten in Abfrageparametern können in URLs, Logs und der Shell-Historie offengelegt werden.

### Optionale Such- und News-Oberfläche

Remote-MCP stellt `render_results` am oben genannten Standard-Endpunkt bereit. Datentools wie `search`, `news` und `ask` liefern Ergebnisse, ohne automatisch Karten anzuzeigen. Wenn eine Quellenliste hilfreich ist, kann das Modell vorhandene Ergebnisse auswählen oder kombinieren und an `render_results` übergeben. Das Tool liefert in MCP-Apps-Clients Quellenkarten und andernorts eine vollständige, gut lesbare Textliste. Das Rendern wiederholt keine Suche und verbraucht keine Such-Credits; ein UI-URL-Parameter ist nicht erforderlich.

HTTP und stdio melden beide das quadratische Search1API-Logo über die Standard-Metadaten `serverInfo.icons`. Das PNG mit 512×512 Pixeln wird öffentlich unter `https://mcp.search1api.com/assets/icon-square.png` ausgeliefert, ohne Authentifizierung und ohne Weiterleitungen. Die Server Card und das Registry-Manifest verwenden dasselbe Symbol. Die Clients entscheiden, ob sie es anzeigen; es ersetzt kein Symbol, das ein Plugin-Verzeichnis separat speichert.

Argumente, Limits und Fallback-Verhalten beschreibt der [Rendering-Vertrag](docs/render-results.md). Das npm-Paket enthält diesen Renderer ab Version 0.8.0. Aktualisieren Sie bestehende Installationen und starten Sie die MCP-Verbindung neu; `npx -y search1api-mcp@latest` startet das zuletzt veröffentlichte Paket.

Verbinden Sie sich nach einer Änderung der URL neu oder aktualisieren Sie die Tool-Definitionen des Connectors, da Clients diese zwischenspeichern können. Diese URL-Einstellung gilt nur für Remote-MCP; das Verhalten des lokalen stdio-Modus bleibt unverändert. Details und den Veröffentlichungsstatus finden Sie unter [MCP Apps UI](docs/mcp-ui.md).

### Claude Desktop

```json
{
  "mcpServers": {
    "search1api": {
      "url": "https://mcp.search1api.com/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_SEARCH1API_KEY"
      }
    }
  }
}
```

### Claude.ai (Web)

Installieren Sie Search1API aus dem [Claude-Verzeichnis](https://claude.ai/directory/search1api), klicken Sie auf **Connect** und melden Sie sich mit Ihrem Search1API-Konto an.

Fügen Sie `https://mcp.search1api.com/mcp` nicht über **Add custom connector** hinzu: Das erzeugt einen separaten benutzerdefinierten Connector, den Claude nach dem Host der URL (`mcp.search1api.com`) benennt, sofern Sie keinen Namen eingeben.

### Cursor

Installieren Sie das Cursor-Plugin (empfohlen): Dieses Repository enthält Agent-Plugins-Dateien `plugin.json` + `mcp.json` (portabel) sowie `.cursor-plugin/plugin.json` (Cursor-Marketplace-Metadaten / Logo) für Remote-MCP mit OAuth. Reichen Sie es über [cursor.directory](https://cursor.directory) / den Cursor Marketplace ein oder installieren Sie es dort, und melden Sie sich an, wenn Sie dazu aufgefordert werden.

Kopieren Sie die Plugin-Dateien für lokale Tests nach `~/.cursor/plugins/local/search1api` (`plugin.json`, `.cursor-plugin/`, `mcp.json`, `assets/`). Legen Sie keine symbolischen Links von außerhalb dieses Verzeichnisses an – Cursor lehnt externe Symlink-Ziele ab.

Oder konfigurieren Sie manuell:

```json
{
  "mcpServers": {
    "search1api": {
      "url": "https://mcp.search1api.com/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_SEARCH1API_KEY"
      }
    }
  }
}
```

### Antigravity

Installieren Sie das Antigravity-Plugin: `antigravity-plugin/` enthält das Manifest, `mcp_config.json` (Remote-MCP mit OAuth), den Search1API-Skill und eine README für den Marketplace. Installieren Sie es direkt von GitHub und melden Sie sich an, sobald sich der Browser öffnet:

```bash
agy plugin install https://github.com/superagents-lab/search1api-mcp/tree/main/antigravity-plugin
```

Führen Sie für lokale Tests aus einem Checkout `agy plugin validate --strict ./antigravity-plugin` und `agy plugin install ./antigravity-plugin` aus.

### VS Code

```json
{
  "servers": {
    "search1api": {
      "type": "http",
      "url": "https://mcp.search1api.com/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_SEARCH1API_KEY"
      }
    }
  }
}
```

### Claude Code

```bash
claude mcp add --transport http search1api https://mcp.search1api.com/mcp \
  --header "Authorization: Bearer YOUR_SEARCH1API_KEY"
```

### Windsurf

```json
{
  "mcpServers": {
    "search1api": {
      "serverUrl": "https://mcp.search1api.com/mcp?apiKey=YOUR_SEARCH1API_KEY"
    }
  }
}
```

## Agent Skill

Der Agent Skill ist zu [search1api-cli](https://github.com/superagents-lab/search1api-cli) umgezogen. Installation:

```bash
npm install -g search1api-cli
npx skills add superagents-lab/search1api-cli
```

## Lokaler Modus (stdio)

Wenn Sie den Server lieber lokal betreiben möchten, verwenden Sie Node.js 20 oder neuer mit npx – ein Klonen ist nicht nötig:

```json
{
  "mcpServers": {
    "search1api": {
      "command": "npx",
      "args": ["-y", "search1api-mcp"],
      "env": {
        "SEARCH1API_KEY": "YOUR_SEARCH1API_KEY"
      }
    }
  }
}
```

Um Anfragen über eine andere Search1API-kompatible Adresse zu senden, etwa ein New-API-Gateway mit dem Search1API-Plugin, setzen Sie `SEARCH1API_API_URL` auf diese Basis-URL (zum Beispiel `https://your-gateway.example.com/search1api`) und `SEARCH1API_KEY` auf den dort gültigen Schlüssel.

Bei selbst gehosteten HTTP-Deployments hinter einem Proxy tragen Sie alle internen Hostnamen,
die den Node.js-Prozess erreichen, in die kommagetrennte Umgebungsvariable `MCP_ALLOWED_HOSTS` ein.
`mcp.search1api.com` und localhost-Adressen sind standardmäßig erlaubt.
Browserbasierte Clients, die einen `Origin`-Header senden, müssen zusätzlich mit den Hostnamen
ihrer vertrauenswürdigen Origins in der kommagetrennten Variable
`MCP_ALLOWED_ORIGINS` eingetragen werden. Anfragen von serverseitigen MCP-Clients
enthalten normalerweise keinen `Origin` und benötigen keinen Eintrag.

## Tools

### search
Durchsucht das Web mit Search1API. Die Ergebnisse haben eine zitierfähige Struktur aus `id`/`title`/`url`. Übergeben Sie die URL eines Ergebnisses an `crawl`, wenn Sie die vollständige Seite benötigen.

| Parameter | Erforderlich | Standard | Beschreibung |
|-----------|----------|---------|-------------|
| `query` | Ja | - | Suchanfrage |
| `max_results` | Nein | 10 | Anzahl der Ergebnisse |
| `search_service` | Nein | google | google, bing, bingcn, duckduckgo, yahoo, yandex, x, reddit, github, youtube, arxiv, wechat, bilibili, imdb, wikipedia, grokipedia |
| `page` | Nein | 1 | Ergebnisseite (1–100); nur bing, bingcn, baidu und grokipedia unterstützen Paginierung |
| `crawl_results` | Nein | 0 | Anzahl der Top-Ergebnisse, deren vollständiger Inhalt abgerufen wird; jeder erfolgreiche Abruf kostet 1 Credit zusätzlich zur Suchanfrage (Grundpreis 1 Credit) |
| `include_sites` | Nein | [] | Einzuschließende Websites |
| `exclude_sites` | Nein | [] | Auszuschließende Websites |
| `time_range` | Nein | - | day, week, month, year |

Die Ergebnisse enthalten `published_date` in `metadata`, sofern die Suchmaschine es liefert; `github`-Ergebnisse ergänzen `kind`, `stars`, `language` und `num_comments`.

### news
Sucht nach Nachrichtenartikeln. `hackernews`-Ergebnisse verlinken auf den Diskussions-Thread und ergänzen `story_url`, `points` und `num_comments` in `metadata`.

| Parameter | Erforderlich | Standard | Beschreibung |
|-----------|----------|---------|-------------|
| `query` | Ja | - | Suchanfrage |
| `max_results` | Nein | 10 | Anzahl der Ergebnisse |
| `search_service` | Nein | bing | google, bing, duckduckgo, yahoo, hackernews |
| `crawl_results` | Nein | 0 | Anzahl der Top-Ergebnisse, deren vollständiger Inhalt abgerufen wird; jeder erfolgreiche Abruf kostet 1 Credit zusätzlich zur News-Anfrage (Grundpreis 1 Credit) |
| `include_sites` | Nein | [] | Einzuschließende Websites |
| `exclude_sites` | Nein | [] | Auszuschließende Websites |
| `time_range` | Nein | - | day, week, month, year |

### crawl
Extrahiert den Inhalt einer URL.

| Parameter | Erforderlich | Beschreibung |
|-----------|----------|-------------|
| `url` | Ja | Abzurufende URL |
| `highlights` | Nein | Was Sie auf der Seite suchen. Liefert nur die passenden Abschnitte wörtlich und in Seitenreihenfolge in `highlights` (verbunden in `text`) statt der ganzen Seite. +2 Credits pro Seite, nur wenn geliefert |
| `summary` | Nein | Liefert eine kurze Zusammenfassung der Seite (Überblick + bis zu 6 Kernpunkte) in `summary` (und `text`) statt der ganzen Seite. +2 Credits pro Seite, nur wenn geliefert |
| `summary_prompt` | Nein | Worauf sich die Zusammenfassung konzentrieren und wie sie lauten soll; aktiviert `summary` |
| `include_content` | Nein | Mit `highlights` oder `summary` zusätzlich die ganze Seite in `text` |

### sitemap
Ruft alle zugehörigen Links einer URL ab.

| Parameter | Erforderlich | Beschreibung |
|-----------|----------|-------------|
| `url` | Ja | URL, deren Sitemap abgerufen werden soll |

### trending
Ruft Trendthemen beliebter Plattformen ab.

| Parameter | Erforderlich | Standard | Beschreibung |
|-----------|----------|---------|-------------|
| `search_service` | Ja | - | github, hackernews, x |
| `max_results` | Nein | 10 | Anzahl der Einträge |
| `country` | Nein | - | nur x: zweistelliger Ländercode wie US, JP oder GB; ohne Angabe weltweit |
| `woeid` | Nein | - | nur x: Yahoo-WOEID eines Landes oder einer Stadt; hat Vorrang vor `country` |

### ask
Agentische Suche: Beschreiben Sie Ihren Bedarf in natürlicher Sprache, und Search1API wählt bis zu fünf Suchmaschinen und einen Zeitraum aus, verwirft themenfremde Ergebnisse und liefert höchstens 10 zitierfähige Ergebnisse, nach Relevanz sortiert. Das Ergebnis enthält außerdem `intent` (verwendete Stichwörter, Suchmaschinen und Zeitfenster) und `errors` (Suchmaschinen, die ausgefallen sind, während andere abgeschlossen wurden). Kostet 5 Credits pro abgeschlossener Anfrage; verwenden Sie `search`, wenn Sie die Suchmaschine bereits kennen.

| Parameter | Erforderlich | Beschreibung |
|-----------|----------|-------------|
| `query` | Ja | Die Anfrage in natürlicher Sprache, bis zu 500 Zeichen |

### maps
Findet lokale Unternehmen und Orte auf Google Maps. Liefert pro Aufruf eine Seite mit bis zu 20 Orten als zitierfähige Ergebnisse: `title` ist der Name, `url` der Google-Maps-Link, und `metadata` enthält, sofern verfügbar, Adresse, Telefon, Website, Kategorie, Bewertung, Anzahl der Rezensionen, Koordinaten, Öffnungszeiten, aktuellen Öffnungsstatus und Preisniveau. Kostet 3 Credits pro Seite, unabhängig von der Anzahl der Orte.

| Parameter | Erforderlich | Standard | Beschreibung |
|-----------|----------|---------|-------------|
| `query` | Ja | - | Wonach gesucht wird, z. B. "coffee shops" oder "dentists in Austin" |
| `country` | Nein | us | Zweistelliger Ländercode |
| `language` | Nein | en | Ergebnissprache, z. B. en, de oder zh-CN |
| `location` | Nein | - | `{ latitude, longitude, zoom? }` für die Suche um einen Punkt; ab Seite 2 erforderlich |
| `page` | Nein | 1 | Google-Maps-Seite 1-6; jede Seite ist ein eigener Aufruf |
| `max_results` | Nein | 20 | Anzahl der Orte aus der Seite (1-20); weniger Orte senken den Preis nicht |

### query_dataset
Beantwortet eine Frage aus einem kuratierten Datensatz von Fakten, die aus vielen Quellen gesammelt und gegeneinander geprüft wurden, statt das offene Web zu durchsuchen. Der erste Datensatz ist `gta6` mit Gameplay-Wissen zu GTA 6 (Grand Theft Auto VI). Jeder Fakt ist ein zitierbares Ergebnis: `title` ist der Fakt, `url` seine beste Quelle, und `metadata` enthält Relevanz, Konfidenz, die Zahl unabhängiger Quellen, ob Quellen widersprechen (mit den abweichenden Angaben) und alle Quellenlinks. Ist `found` false, hat der Datensatz keine Antwort. Kostet 1 Credit, nur wenn `found` true ist.

| Parameter | Erforderlich | Standard | Beschreibung |
|-----------|--------------|----------|--------------|
| `dataset` | Ja | - | Abzufragender Datensatz: `gta6` |
| `query` | Ja | - | Die Frage in natürlicher Sprache, bis 500 Zeichen; andere Sprachen werden vor dem Abgleich übersetzt |
| `max_results` | Nein | 5 | Anzahl der Fakten (1-10) |

### deepcrawl
Liest viele Seiten einer Website in einem einzigen Task, etwa einen Dokumentationsbereich. Findet die URLs der Website über ihre Sitemap, behält die, die zu den Pfadregeln passen, und liefert bis zu `max_pages` Seiten als zitierfähige Ergebnisse: `title`, `url` und den Markdown-Inhalt der Seite in `text`. Das Ergebnis enthält außerdem `stats` (gefunden, passend, durch das Limit ausgelassen, gecrawlt, fehlgeschlagen), `failed` (URLs, die nicht gelesen werden konnten, mit Grund), die `message` der API und `result_url`, eine JSON-Datei mit allen Seiten in voller Länge. Kostet 20 Credits pro gestartetem Task, unabhängig von der Anzahl der Seiten.

Das Tool wartet bis zu etwa 45 Sekunden. Läuft der Crawl dann noch, liefert es `status: "running"` mit einer `task_id`; ein erneuter Aufruf von `deepcrawl` mit dieser `task_id` holt die Seiten ab, kostet nichts und startet keinen neuen Crawl. Der Seitentext ist auf 8.000 Zeichen pro Seite und 80.000 insgesamt begrenzt; gekürzte Seiten tragen `metadata.truncated: true`, den vollständigen Text enthält `result_url`.

| Parameter | Erforderlich | Standard | Beschreibung |
|-----------|----------|---------|-------------|
| `url` | Ja, außer mit `task_id` | - | Zu crawlende Website oder Bereich, z. B. `https://example.com/docs/` |
| `max_pages` | Nein | 10 | Höchstzahl zu lesender Seiten (1-50), in Fundreihenfolge nach den Pfadregeln; der Preis ist unabhängig von der Anzahl |
| `include_paths` | Nein | - | Bis zu 20 URL-Pfadregeln für die zu lesenden Seiten. Ohne `*` ist eine Regel ein Pfadpräfix an Segmentgrenzen (`/docs` passt auf `/docs/api`, nicht auf `/docsearch`); mit `*` muss sie den ganzen Pfad treffen, und `*` passt auch auf `/` |
| `exclude_paths` | Nein | - | Bis zu 20 Pfadregeln für auszulassende Seiten, gleiche Syntax; Ausschluss hat Vorrang |
| `type` | Nein | sitemap | `sitemap` nutzt die Sitemap der Website oder, wenn keine existiert, die Links der Startseite; `all` nutzt alle von der Start-URL aus gefundenen Links |
| `task_id` | Nein | - | `task_id` eines noch laufenden Crawls; fragt nur dessen Status ab, die übrigen Parameter werden ignoriert |

### screenshot
Erstellt einen Screenshot einer öffentlichen Webseite oder macht aus einem X-(Twitter-)Post-Link ein sauberes Bild des Posts. Eine Seite wird in einem echten Browser aufgenommen: standardmäßig der erste Bildschirm, mit `full_page` die ganze Seite oder mit `selector` ein einzelnes Element. Ein `/status/`-Link von `x.com` oder `twitter.com` wird als Post-Karte mit Autor, Text, Fotos oder Video-Vorschaubild, zitiertem Post und Zählern gezeichnet, optional auf einem Hintergrund. Das Tool liefert das Bild selbst sowie `structuredContent` mit `url`, `kind` (`page` oder `x_post`), `content_type`, `bytes` und `request_id`. Kostet 2 Credits pro Bild.

| Parameter | Pflicht | Standard | Beschreibung |
|-----------|---------|----------|--------------|
| `url` | Ja | - | Aufzunehmende Seite oder ein X-Post-Link |
| `full_page` | Nein | false | Die ganze scrollbare Seite aufnehmen (nur Seiten) |
| `selector` | Nein | - | CSS-Selektor eines einzelnen Elements (nur Seiten, nicht mit `full_page`) |
| `width` / `height` | Nein | 1440 / 900 | Größe des Browserfensters (nur Seiten) |
| `color_scheme` | Nein | light | `light` oder `dark`: Farbschema der Seite bzw. Theme der Post-Karte |
| `format` | Nein | webp | `webp`, `jpeg` oder `png` |
| `background` | Nein | none | Hintergrund um eine Post-Karte: `none`, `light`, `dark`, `sunset`, `ocean`, `forest`, `candy` (nur X-Posts) |
| `show_metrics` | Nein | true | Antworten, Reposts, Likes und Aufrufe auf der Post-Karte zeigen (nur X-Posts) |

### social
Liefert strukturierte Daten von Social-Media-Plattformen: X, Instagram, Facebook, TikTok, YouTube und Reddit. Wählen Sie eine `platform` und einen ihrer Endpunkte und übergeben Sie den Parameter, den dieser Endpunkt benötigt. Das Tool gibt das JSON der API zurück: `success`, `platform`, `endpoint`, `data` (das Objekt unter seinem eigenen Schlüssel, etwa `profile`, `post` oder `video`, oder `items` bei einer Liste), `pagination` (`next_cursor`, `has_more`) bei Listen-Endpunkten, `credits_used` und `request_id`. Felder sind in snake_case, Zähler sind Ganzzahlen, `created_at` ist ISO 8601 in UTC, und unbekannte Felder fehlen. Kostet 1 Credit pro Aufruf und 3 für jeden `instagram`-Aufruf; bei einem Fehler oder einer leeren Liste wird nichts berechnet.

| Parameter | Erforderlich | Beschreibung |
|-----------|----------|-------------|
| `platform` | Ja | x, instagram, facebook, tiktok, youtube, reddit |
| `endpoint` | Ja | Einer der Endpunkte der Plattform aus der Tabelle unten |
| `handle` | Nein | Handle oder Benutzername des Kontos, mit oder ohne führendes @; bei facebook der Benutzername der Seite. Bei tiktok `video` ist es der Benutzername des Autors und gehört nur zu `id` |
| `url` | Nein | Öffentliche URL des Profils, der Seite, des Posts, Videos, Kanals, Subreddits oder Threads; vollständige URLs, keine Kurzlinks |
| `id` | Nein | Die ID des Objekts auf der Plattform: eine X-Post-ID, ein Instagram-Shortcode, eine numerische Facebook-Seiten-ID, eine TikTok-Video-ID oder eine YouTube-Video- oder Kanal-ID |
| `query` | Nein | Suchbegriffe für einen Such-Endpunkt |
| `cursor` | Nein | `pagination.next_cursor` der vorherigen Seite, um die nächste abzurufen. Bei youtube `video/comments` listet der `replies_cursor` eines Kommentars dessen Antworten auf |
| `sort` | Nein | Reihenfolge der Ergebnisse. x `search`: `latest` (Standard), `top`. reddit `search`: `relevance` (Standard), `hot`, `top`, `new`, `comments`. reddit `subreddit`: `hot` (Standard), `new`, `top`, `rising`. reddit `post/comments`: `best` (Standard), `top`, `new`, `controversial`, `old`, `qa` |
| `time` | Nein | Zeitraum. youtube `search`: `day`, `week`, `month`, `year`. reddit `search` und `subreddit`: `hour`, `day`, `week`, `month`, `year`, `all`, angewendet auf `sort` `top` |
| `language` | Nein | Sprachcode des Transkripts, z. B. en (Standard), für youtube `video/transcript` |
| `name` | Nein | Name des Subreddits, mit oder ohne `r/`, für reddit `subreddit` |

Ein Endpunkt benötigt einen der Parameter aus seiner Spalte „Benötigt“. Wird ein Endpunkt angefragt, den die Plattform nicht hat, liefert das Tool einen Fehler mit den Endpunkten der Plattform, ohne die API aufzurufen.

| Plattform | Endpunkt | Benötigt | Optional |
|-----------|----------|----------|----------|
| `x` | `search` | `query` | `sort`, `cursor` |
| `x` | `profile` | `handle` oder `url` | - |
| `x` | `user/posts` | `handle` oder `url` | `cursor` |
| `x` | `post` | `url` oder `id` | - |
| `x` | `post/replies` | `url` oder `id` | `cursor` |
| `x` | `post/thread` | `url` oder `id` | - |
| `x` | `trends` | - | `country`, `woeid` |
| `instagram` | `search` | `query` | - |
| `instagram` | `reels/search` | `query` | `cursor` |
| `instagram` | `profile` | `handle` oder `url` | - |
| `instagram` | `user/posts` | `handle` oder `url` | `cursor` |
| `instagram` | `post` | `url` oder `id` | - |
| `instagram` | `post/comments` | `url` oder `id` | - |
| `facebook` | `profile` | `url` oder `id` oder `handle` | - |
| `facebook` | `profile/posts` | `url` oder `id` oder `handle` | `cursor` |
| `tiktok` | `profile` | `handle` oder `url` | - |
| `tiktok` | `video` | `url` oder `id` | `handle` |
| `youtube` | `search` | `query` | `time` |
| `youtube` | `channel` | `handle` oder `url` oder `id` | - |
| `youtube` | `video` | `url` oder `id` | - |
| `youtube` | `video/transcript` | `url` oder `id` | `language` |
| `youtube` | `video/comments` | `url` oder `id` | `cursor` |
| `reddit` | `search` | `query` | `sort`, `time`, `cursor` |
| `reddit` | `subreddit` | `name` oder `url` | `sort`, `time`, `cursor` |
| `reddit` | `post` | `url` | - |
| `reddit` | `post/comments` | `url` | `sort`, `cursor` |

### ecommerce
Liefert strukturierte Produktdaten von E-Commerce-Websites: Amazon, Walmart, eBay, Etsy, Flipkart, Myntra, Google Shopping und Wayfair. Wählen Sie eine `platform` und einen ihrer Endpunkte und übergeben Sie den Parameter, den dieser Endpunkt benötigt. Das Tool gibt das JSON der API zurück: `success`, `platform`, `endpoint`, `data` (`product` für ein Produkt oder `items` für Suchergebnisse, Angebote, Rezensionen und andere Listen), `pagination` (`next_cursor`, `has_more`) bei Listen-Endpunkten, `credits_used` und `request_id`. Ein Produkt enthält, sofern die Website sie zeigt, Titel, Marke, Preis (`amount`, `currency`, `raw`), Bewertung, Anzahl der Rezensionen, Bilder, Verfügbarkeit, Verkäufer, Merkmale und Varianten. Kostet 1 Credit pro Aufruf und 2 für die `google_shopping`-Suche; bei einem Fehler oder einer leeren Liste wird nichts berechnet.

| Parameter | Erforderlich | Standard | Beschreibung |
|-----------|----------|---------|-------------|
| `platform` | Ja | - | amazon, walmart, ebay, etsy, flipkart, myntra, google_shopping, wayfair |
| `endpoint` | Ja | - | Einer der Endpunkte der Plattform aus der Tabelle unten |
| `url` | Nein | - | Öffentliche URL der Produktseite; bei einem Such-Endpunkt mit `url` einer Suchergebnisseite der Website; bei `bestsellers` einer Amazon-Ranglistenseite. Vollständige URLs, keine Kurzlinks |
| `id` | Nein | - | Die Produkt-ID der Website: eine Amazon-ASIN, eine Walmart- oder eBay-Artikelnummer oder eine Etsy-Listing-ID |
| `query` | Nein | - | Suchbegriffe oder, für `search/suggestions`, der zu vervollständigende Text |
| `country` | Nein | us oder die Website, die eine `url` nennt | Zweistelliger Ländercode. amazon-Marktplatz: us, gb, ca, de, fr, it, es, nl, be, se, pl, tr, jp, in, au, mx, br, ae, sa, eg. ebay-Website: us, uk, de, fr, it, es, au, ca, ie, at, ch, nl, be, pl, hk, sg, my, ph. google_shopping: das Land des Käufers |
| `language` | Nein | - | Sprachcode der Ergebnisse, z. B. en oder de, für google_shopping `search` |
| `page` | Nein | 1 | Ergebnisseite; jede Seite ist ein eigener Aufruf. `pagination.next_cursor` eines Ergebnisses ist die nächste Seitennummer |
| `sort` | Nein | relevance | Reihenfolge der Ergebnisse. amazon `search`: `relevance`, `price_asc`, `price_desc`, `rating`, `newest`, `best_sellers`. walmart `product/reviews`: `relevance`, `newest` |
| `category` | Nein | - | Kategorie der Rangliste, für amazon `bestsellers`: eine Abteilungs-ID wie `electronics`, eine Kategorieknoten-ID oder `Abteilung/Knoten` wie `electronics/172541` |
| `type` | Nein | bestsellers | Art der Rangliste, für amazon `bestsellers`: `bestsellers`, `new_releases`, `movers_and_shakers`, `most_wished_for`, `most_gifted` |

| Plattform | Endpunkt | Benötigt | Optional |
|-----------|----------|----------|----------|
| `amazon` | `search` | `query` | `country`, `page`, `sort` |
| `amazon` | `search/suggestions` | `query` | - |
| `amazon` | `product` | `url` oder `id` | `country` |
| `amazon` | `product/offers` | `url` oder `id` | `country` |
| `amazon` | `bestsellers` | `category` oder `url` | `country`, `type`, `page` |
| `walmart` | `search` | `query` oder `url` | `page` |
| `walmart` | `product` | `url` oder `id` | - |
| `walmart` | `product/reviews` | `url` oder `id` | `page`, `sort` |
| `ebay` | `search` | `query` oder `url` | `page`, `country` |
| `ebay` | `product` | `url` oder `id` | `country` |
| `etsy` | `search` | `query` | `page` |
| `etsy` | `product` | `url` oder `id` | - |
| `flipkart` | `search` | `query` oder `url` | `page` |
| `flipkart` | `product` | `url` | - |
| `myntra` | `search` | `query` oder `url` | - |
| `myntra` | `product` | `url` | - |
| `google_shopping` | `search` | `query` | `country`, `language`, `page` |
| `wayfair` | `product` | `url` | - |

### send_feedback
Meldet dem Search1API-Team ein falsches, leeres oder unvollständiges Ergebnis, einen Fehler, den Sie nicht beheben konnten, eine Dokumentation, die nicht zum Verhalten passte, oder eine fehlende Funktion. Kostenlos; es werden keine Credits verbraucht. Verfügt der Server über Search1API-Zugangsdaten, wird die Meldung mit diesem Konto und dessen E-Mail-Adresse verknüpft, damit das Team nachfassen kann. Geben Sie keine Zugangsdaten oder privaten Daten an.

| Parameter | Erforderlich | Beschreibung |
|-----------|----------|-------------|
| `message` | Ja | Was schiefgelaufen ist oder gefehlt hat, bis zu 4000 Zeichen |
| `outcome` | Ja | Wie die Aufgabe endete: `blocked` (nicht abgeschlossen), `worked_around` (auf anderem Weg abgeschlossen), `friction` (erst nach Wiederholungen oder Raten abgeschlossen) |
| `intent` | Nein | Was Sie erreichen wollten |
| `expected` | Nein | Was Sie erwartet haben |
| `actual` | Nein | Was stattdessen passiert ist: die Aufrufe in Reihenfolge und der Fehlertext |
| `tool` | Nein | Name des Tools, bei dem das Problem auftrat |
| `category` | Nein | bug, feature_request, docs, other |
| `suggestion` | Nein | Was geholfen hätte |
| `request_id` | Nein | Request-ID des Aufrufs, bei dem das Problem auftrat |
| `model` | Nein | Name Ihres Modells |

## Versionsverlauf

- v0.11.0: Neues Tool `deepcrawl`, das bis zu 50 Seiten einer Website in einem Task liest (20 Credits pro Task; die Abfrage eines laufenden Tasks ist kostenlos)
- v0.17.0: Neues Tool `screenshot`: nimmt eine Webseite auf oder macht aus einem X-Post-Link ein Bild der Post-Karte (2 Credits pro Bild)
- v0.13.0: Neues Tool `query_dataset`, das aus geprüften Faktendatensätzen antwortet, zuerst zum Gameplay von GTA 6 (1 Credit pro beantworteter Frage)
- v0.10.0: Neues Tool `maps` für die Ortssuche auf Google Maps (3 Credits pro Seite mit bis zu 20 Orten)
- v0.7.0: Neues Tool `ask` für agentische Suche. `search` ergänzt die Suchmaschinen `bingcn`, `yandex` und `grokipedia` sowie einen Parameter `page`; `search` und `news` akzeptieren `time_range: "week"` und reichen `published_date` sowie GitHub- und Hacker-News-Felder in den Ergebnis-`metadata` durch

- v0.6.1: Fehlerbehebung – Die MCP-Erkennung (`initialize`, `tools/list`, `resources/*`, `prompts/list`, `server/discover`) erfordert wieder Zugangsdaten. Wurde sie anonym ausgeliefert, zeigten Clients, die „Tools aufgelistet“ mit „angemeldet“ gleichsetzen, einen verbundenen Zustand an, ohne dass sich der OAuth-Ablauf auslösen ließ; die 401-Aufforderung beantwortet nun jede nicht authentifizierte Anfrage und stellt so die OAuth-Anmeldung beim Verbindungsaufbau wieder her. Die Sichtbarkeit in Verzeichnissen bleibt über die statische Server Card und die Registry-Metadaten unverändert
- v0.6.0: Die MCP-Erkennung (`initialize`, `tools/list`, `resources/*`, `prompts/list`, `server/discover`) wird ohne Zugangsdaten ausgeliefert, damit Clients und Verzeichnisse Tools vor der Anmeldung auflisten können; Tool-Aufrufe erfordern weiterhin OAuth oder einen API-Schlüssel. Der stdio-Modus startet ohne `SEARCH1API_KEY` und liefert Tool-Metadaten, lehnt erst beim Aufruf ab. Fehlerhafte Anfragen werden als JSON-RPC statt als HTML-Fehlerseite beantwortet
- v0.5.4: OAuth-Issuer nach `clerk.s1.dev` verlegt und über `OAUTH_AUTHORIZATION_SERVER` konfigurierbar; MCP-Server-Card unter `/.well-known/mcp/server-card.json` veröffentlicht; OAuth-Discovery-Dokumente senden nun Cache-Header
- v0.5.3: OAuth-Ressourcen- und Tool-Metadaten erfordern keine OIDC-Sitzungs-Scopes mehr; Registry-Badges für Smithery und Glama hinzugefügt
- v0.5.2: Die MCP-`Origin`-Validierung läuft nun vor dem Parsen der Anfrage und der Authentifizierung; selbst gehostete HTTP-Deployments können vertrauenswürdige Browser-Origins über `MCP_ALLOWED_ORIGINS` konfigurieren
- v0.5.1: Dokumentation, LobeHub-Manifest und MCP-Registry-Metadaten synchronisiert; `robots.txt` wird auf dem Transport-Host ausgeliefert
- v0.5.0: Unterstützung für MCP 2026-07-28 mit automatischer Protokollaushandlung; zustandslose Kompatibilität für HTTP-Clients aus der Zeit von 2025; Authentifizierung auf Anfrageebene
- v0.4.0: Strukturierte Ausgabeschemata, OAuth-Sicherheitsschemata, Sicherheitsannotationen und Metadaten für die offizielle MCP-Registry
- v0.3.1: OAuth-2.1-Unterstützung für Remote-MCP; veraltetes Reasoning-Tool entfernt
- v0.3.0: Remote-MCP-Unterstützung über Streamable HTTP; API-Schlüssel-Authentifizierung pro Sitzung
- v0.2.0: Fallback-Unterstützung für `.env` zur LibreChat-Integration
- v0.1.8: Suchdienste für X (Twitter) und Reddit
- v0.1.7: Trending-Tool für GitHub und Hacker News
- v0.1.6: Wikipedia-Suchdienst
- v0.1.5: Neue Suchparameter und Dienste (arxiv, wechat, bilibili, imdb)
- v0.1.3: News-Suche
- v0.1.2: Sitemap
- v0.1.1: Web-Crawling
- v0.1.0: Erstveröffentlichung

## Lizenz

MIT

## UI und Drittanbieter-Quellenangaben

Die MCP-Apps-Ansicht `render_results` zeigt vorhandene Quellen als Karten mit Titeln und Domains. Jeder Client erhält zusätzlich die vollständige Text- und strukturierte Ergebnisliste. Die Komponente ist von [Rare UI](https://rareui.com) von Swami Malode übernommen und angepasst. Die zugehörigen Bedingungen (MIT + Commons Clause + Attribution) sind in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) wiedergegeben.

Einrichtung der UI, Sandbox-Origin und Release-Prüfungen: [MCP Apps UI](docs/mcp-ui.md).
