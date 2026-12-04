# Die Prüfung des SternenClans

Warrior-Cats-Schnitzeljagd zum 11. Geburtstag am **4. Dezember** – eine statische Web-App (PWA), die offline läuft. Kein Server, kein Login, keine Kosten.

## Ablauf (ca. 2 Stunden)

Sonnenuntergang am 4.12. ist gegen **16:15 Uhr** → gegen **14:00 Uhr** starten (ca. 2 Stunden inkl. Heimweg).

| Zeit | Station | Ort | Rätsel |
|---|---|---|---|
| 0:00 | 1 Das Lager | Zuhause, am Tisch | Einleitung, Rollenkarten, Clan-Quiz → Rätsel „kein Specht, kein Geschenk“ |
| 0:12 | 2 Der Lagerausgang | Haustür | Versteckte Pfotenschrift-Tafel suchen, Botschaft „WIE VIELE LATERNEN“ |
| 0:20 | 3 Am Donnerweg | Ende unserer Straße | Laternen unterwegs zählen |
| 0:30 | 4 Die Grenze | Feldrand | Ruf der Eule: Eulenrufe zählen |
| 0:40 | 5 Das Jagdgebiet | Weg am Feld, Höhe Baum im Feld | 5 versteckte Beutekarten → Wort „EICHE“ |
| 0:52 | 6 Die Wächter-Eiche | Waldrand an der Querstraße | Krallen-Code aus den Rollenkarten |
| 1:02 | 7 Der Heilerbau | hinter dem Bolzplatz | Kräuterkunde |
| 1:12 | 8 Die falsche Spur | Feldweg, Südost-Ecke | Welche Botschaft ist vom SchattenClan? |
| 1:20 | 9 Der Schatz des Mondsteins | Wäldchen an der Nordost-Ecke | QR-Karte am großen Baum scannen, dann die Truhe in der Nähe suchen, gemeinsam den Bann brechen (alle Finger aufs Mondsiegel auf dem Tablet), erst dann darf sie mit |
| 1:25 | Heimweg | denselben Weg zurück | ca. 1 km, Truhe wird mitgetragen, ggf. schon in der Dämmerung (Taschenlampen!) |
| 1:45 | 10 Heimkehr ins Lager | Zuhause | Zahlenschloss öffnen → Kriegerzeremonie, Kuchen |

Nach jeder Station zeigt die App den Hinweis zum nächsten Versteck und die **Territoriumskarte** (`js/territory.js`), deren Nebel sich mit jeder Station lichtet. Optional: **„Witterung aufnehmen“** (heiß/kalt per GPS), wenn für die nächste Station eine Position gespeichert ist.

Die Stationen 2, 4, 6 und 8 geben je ein **Krallenzeichen** (Ziffer). Zusammen ergeben sie den Code für das Zahlenschloss.

## Was ist was

- `privat/` – **nur lokal** (in `.gitignore`): Ablauf und Verstecke mit echten Orten. Hier gehört alles Private hin.

- `js/config.js` – **der gesamte Spielinhalt** (außer den Kindern). Texte, Rätsel, Tipps, Verstecke. Alles mit `ANPASSEN` vor Ort prüfen.
- `#/gm` – Spielleitung (PIN in `config.js`): **Clan einrichten** (wer ist dabei, Namen, w/m, Rollen – es gibt keine Standardnamen, alles wird hier eingetragen), Lösungen, Verstecke, Stationen überspringen, Spielstand zurücksetzen (Namen bleiben; zum Löschen „🗑 Alle Namen löschen“).
- `print.html` – Druckvorlagen: Spielleitungs-Blatt, QR-Karten, Rollenkarten, Beutekarten, Urkunden.

## Lokal testen

```sh
python3 -m http.server 8000
# → http://localhost:8000
```

## Kostenlos veröffentlichen (GitHub Pages)

1. Neues **öffentliches** Repo auf GitHub anlegen, diesen Ordner hochladen.
2. Repo → Settings → Pages → Branch `main`, Ordner `/ (root)`.
3. Nach ca. 1 Minute erreichbar unter `https://<name>.github.io/<repo>/`.

Hinweis: Bei einem öffentlichen Repo ist der Code (inkl. Lösungen) einsehbar. Für 11-Jährige egal, nur den Link vorher nicht herumschicken.

**Nach jeder Änderung** in `sw.js` die `VERSION` hochzählen, sonst zeigen Geräte die alte, zwischengespeicherte Version.

## Vorbereitung – Checkliste

- [ ] Spielleitung → „Clan einrichten“: wer ist dabei, Namen, Rollen – **am Gerät, von dem aus gedruckt wird**
- [ ] Tablet einrichten, siehe „Tablet vorbereiten“ unten
- [ ] Strecke ablaufen: Versteck-Texte anpassen, **Laternen an der Kreuzung zählen** und eintragen
- [ ] `print.html` **von der veröffentlichten Adresse** drucken (Rollenkarten und Urkunden enthalten die eingerichteten Namen)
- [ ] QR-Karten und Beutekarten laminieren bzw. in Klarsichthüllen (Dezember = nass)
- [ ] Truhe + 4-stelliges Zahlenschloss kaufen, auf den Code einstellen (steht im Spielleitungs-Blatt)
- [ ] Urkunden + Mondsteine (einer pro Kind) in die Truhe – die App verrät nicht, wie viele es sind
- [ ] **Strecke mit dem Spiel-Tablet ablaufen** (Standort an, Chrome Standort erlauben): in der Spielleitung an jedem Versteck auf „📍 Position“ tippen. Ungenauer als ±15 m? Kurz warten und nochmal tippen.
- [ ] Ca. 1 Stunde vorher: QR-Karten, Beutekarten und Truhe verstecken (zweiter Erwachsener?). Station 9: QR-Karte an den großen Baum, die Truhe **ein paar Meter entfernt** und nicht direkt sichtbar – die Kinder suchen sie erst nach dem Scannen
- [ ] Tablet: Seite **im WLAN zu Hause einmal komplett öffnen** (dann läuft sie offline), Lautstärke hoch, Akku voll
- [ ] Testlauf: einmal komplett durchspielen, dann in `#/gm` „Spielstand zurücksetzen“
- [ ] Taschenlampen, Powerbank, Gefrierbeutel fürs Tablet bei Regen

## Tablet vorbereiten

Beim ersten Öffnen (und nach „Spielstand zurücksetzen“) zeigt die App den Bildschirm **Vorbereitung**:

1. **📍 GPS-QR scannen**: `privat/GPS-QR-Tablet.pdf` (oder Spielleitung → „QR für die GPS-Punkte“ an dem Gerät, auf dem die Punkte gespeichert sind)
2. **🐾 Kinder-QR scannen**: am Laptop Spielleitung → Clan einrichten → Speichern → „QR für die Kinder“
3. Häkchen prüfen → **Spiel starten** → Tablet den Kindern geben

Die QR-Codes lassen sich auch mit der Kamera-App scannen. Die GPS-Punkte werden ergänzt, nicht ersetzt.

## Gut zu wissen

- **Das Repo ist öffentlich.** Keine Straßennamen, Adressen oder echten Namen der Kinder in hochgeladene Dateien schreiben. Namen nur in der Spielleitung eintragen (bleiben auf dem Gerät), Orte nur in `privat/`.

- **Ein Tablet für alle** ist der Hauptmodus. Zusätzliche Handys (zu zweit) können parallel mitspielen – jedes Gerät hat seinen eigenen Spielstand und muss vorher über die Start-Adresse **„Spiel starten“** gedrückt haben.
- **Spaziergänger:** Wer eine QR-Karte mit einem Gerät scannt, auf dem das Spiel nicht eingerichtet/gestartet ist, sieht nur den Hinweis „Hier läuft gerade eine Schnitzeljagd! … Bitte hängen lassen“ – die Station öffnet sich nicht. Das gilt auch fürs eigene Handy beim Verstecken. Zeigt das Tablet den Hinweis (Speicher gelöscht), die Start-Adresse ohne `#/s/…` öffnen (z. B. Start-QR) → Vorbereitung.
- QR-Codes können mit dem **Scanner in der App** oder mit der **normalen Kamera-App** gescannt werden. Falls nichts geht: den Spurcode unter dem QR eintippen.
- **Android/Chrome:** Chrome-Menü (⋮) → **„App installieren“** (heißt manchmal „Zum Startbildschirm hinzufügen“ → „Installieren“). Dann startet die App im Vollbild ohne Adressleiste und ohne Android-Leisten (wischen vom Rand holt sie kurz zurück). Wurde sie früher schon hinzugefügt: altes Symbol entfernen und neu installieren, sonst bleibt es eine einfache Verknüpfung mit Leisten. Spielstand bleibt derselbe wie in Chrome.
- Auch ohne Installation schaltet die App bei „Spiel starten“ in den Vollbildmodus, und der Bildschirm geht während des Spiels nicht aus. Nach dem Neuladen holt das erste Antippen den Vollbildmodus zurück.
- Auf iPad/iPhone dagegen **nicht** zum Home-Bildschirm hinzufügen, sondern in Safari spielen – sonst öffnen QR-Links aus der Kamera-App einen anderen Spielstand.
- Tipps werden zeitverzögert freigeschaltet (nach 1, 3, 5 Minuten an einer Station).
- **GPS ohne Mobilfunk** braucht für den ersten Fix draußen evtl. 1–2 Minuten. Am besten kurz vor dem Losgehen draußen „Witterung aufnehmen“ einmal öffnen. Im Wald ist GPS ungenauer (10–20 m) – die Witterung bringt die Kinder in die Nähe, den Rest erledigt der Hinweistext.
- Die Witterung zeigt nur heiß/kalt (Entfernung), keine Richtung – funktioniert also auch ohne Kompass-Sensor.

## Klänge

Eule, Wind und Fauchen sind echte Aufnahmen von Wikimedia Commons (CC BY 4.0 bzw. CC0) – Urheber und Links in [`sounds/LIZENZEN.md`](sounds/LIZENZEN.md). Melodien und Hall werden im Browser erzeugt. Die Fotos der Beutekarten stammen ebenfalls von Wikimedia Commons, Nachweise in [`images/beute/LIZENZEN.md`](images/beute/LIZENZEN.md).
