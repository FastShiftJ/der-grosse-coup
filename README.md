# Der große Coup

3D-Schleichspiel von Fast-Shift_J Studios, allein oder mit bis zu vier Leuten. Zwei Orte (Museum Valpurna, Casino-Schiff MS Raffke), acht Figuren, eine kleine Geschichte, Erfolge und jeden Tag eine neue Aufgabe.

Allein spielen: `index.html` im Browser öffnen genügt. Zusammen spielen braucht den Cloudflare-Worker, deshalb geht es nicht auf GitHub Pages und nicht direkt aus der Datei.

## Bauen, starten, veröffentlichen

    npm ci
    npm run dev          # baut und startet den Worker lokal: http://localhost:8787
    npm run build        # legt das Spiel in dist/ ab
    npx wrangler deploy  # veröffentlicht als „der-grosse-coup“ (Name in wrangler.jsonc)

## Aufbau

- `js/karte.js` – Grundriss des Museums, Räume, Türen, Beute, Wachrunden, Team, Schichten
- `js/schiff.js` – dasselbe für das Schiff. Ein weiterer Ort wäre eine weitere Datei dieser Art
- `js/geschichte.js` – Comic-Szenen, Erfolge, Tagesaufgabe, Freischaltungen
- `js/sim.js` – Spielregeln ohne Grafik (Sicht, Gehör, Spuren, Alarm, Sterne, Spielstand, Begleiter)
- `js/figuren.js`, `js/schiffbau.js`, `js/welt.js` – Comic-Modelle und 3D-Darstellung (three.js r160, liegt in `js/lib`)
- `js/plan.js`, `js/spiel.js` – Grundriss, Menüs, Eingaben, Speichern
- `js/gruppe.js` – Lobby: Raum, Einladung, Figurenwahl
- `js/ton.js` – Musik und Geräusche, im Browser erzeugt
- `worker/index.ts` – Vermittler: ein Durable Object je Raumcode, leitet nur weiter
- `js/net/relaySocket.js`, `room.js` – Verbindung (WebSocket, ersatzweise HTTP) und Raum
- `js/net/party.js` – Spielerliste, Vorgaben, Start, Beitritt, Weggang
- `js/net/hostSession.js` – Coup beim Gastgeber: rechnet, prüft Anfragen, verschickt Änderungen
- `js/net/remoteSession.js`, `puppet.js` – Coup beim Mitspieler: eigene Figur sofort, alles andere überblendet
- `js/net/codec.js` – Nachrichtenformat

## Regeln im Mehrspieler

- Der Browser des Gastgebers rechnet. Geht er, endet der Coup für alle.
- Das Team hat immer vier Figuren. Freie führt der Rechner; man kann sie rufen oder übernehmen.
- Geht ein Mitspieler, übernimmt der Rechner. Mit demselben Code kommt man wieder hinein.
- Ein gemeinsamer Coup pausiert nicht und wird nicht gespeichert.
- Wer etwas am Nachrichtenformat ändert, erhöht `PROTOCOL` in `js/net/codec.js`.

## Spielstand

Liegt im Browser unter `derGrosseCoup.v1`. Ältere Stände laden weiter: Neue Felder werden ergänzt, die Rekorde des Museums behalten ihre Fächer 0, 1, 2, das Schiff bekommt `schiff0` bis `schiff2`.

## Tests

    npm test                              # Regeln und Netz ohne Browser
    npm run dev                           # in einem zweiten Terminal
    npm run test:browser -- ws            # ebenso: http, poll, gemischt, vier, schiff

`test:browser` braucht Playwright (`npm i -g playwright`, dann `npx playwright install chromium`).
