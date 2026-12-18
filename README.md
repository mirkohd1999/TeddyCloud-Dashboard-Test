# TeddyCloud Dashboard TEST

**Experimenteller Teststand – nicht für den produktiven Einsatz freigegeben.**

Dieses separate Repository ist ausschließlich für die Erprobung eines neuen Dashboards gedacht. Es ersetzt oder aktualisiert die bestehende [TeddyCloud Home Assistant Integration](https://github.com/mirkohd1999/TeddyCloud-Home-Assistant-Integration) nicht. Die vorhandene Integration und ihre Karten müssen bereits installiert und geladen sein (entwickelt gegen Kartenstand 0.7.3).

## Installation

[Öffnen in HACS](https://my.home-assistant.io/redirect/hacs_repository/?owner=mirkohd1999&repository=TeddyCloud-Dashboard-Test&category=plugin)

1. Repository in HACS als **Dashboard** hinzufügen und herunterladen. Falls der Link nicht funktioniert, unter HACS → Benutzerdefinierte Repositories die Adresse `https://github.com/mirkohd1999/TeddyCloud-Dashboard-Test` mit der Kategorie Dashboard hinzufügen.
2. Home Assistant im Browser vollständig neu laden.
3. Unter Einstellungen → Dashboards → Dashboard hinzufügen → Community-Dashboards **TeddyCloud Dashboard TEST** wählen (Home Assistant ab 2026.5).

Alternativ ein neues leeres Dashboard anlegen und im Rohkonfigurationseditor Folgendes eintragen:

```yaml
strategy:
  type: custom:teddycloud-dashboard-test
```

Als manuelle Karte in einer eigenen Ansicht lässt sich das Dashboard ebenfalls einfügen:

```yaml
type: custom:teddycloud-dashboard-dev
```

Optional können über `entities` konkrete media_player-Entitäten ausgewählt werden. Ohne diese Einstellung werden TeddyCloud-Tonieboxen automatisch anhand ihrer Entitätsattribute erkannt.

## Inhalte

- Übersicht, Player, Tonie-Bibliothek, Raumlicht und Einstellungen
- Wiederverwendung vorhandener TeddyCloud-Karten
- Responsives Layout mit Home-Assistant-Themenfarben
- Keine neue Backend-Integration, keinerlei zusätzliche Zugangsdaten

## Rücknahme

Nur das neu hinzugefügte Test-Dashboard löschen und anschließend **TeddyCloud Dashboard TEST** in HACS entfernen. Die bestehende TeddyCloud-Integration nicht deinstallieren.

**Teststatus:** JavaScript-Syntax und Registrierung lokal geprüft. Installation und Bedienung in einer echten Home-Assistant-Instanz sind noch nicht verifiziert. Keine stabile Version und kein Release.

Entwickelt von [Mirko HD 1999](https://github.com/mirkohd1999). GPL-2.0-only.
