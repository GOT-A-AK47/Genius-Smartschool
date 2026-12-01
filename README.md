# Genius Smartschool

Een onafhankelijke, privacy-first browserextensie die Smartschool handiger maakt voor leerlingen.

> **Niet-officieel.** Deze extensie is niet gemaakt door, verbonden met of ondersteund door Smartschool of Cegeka. Bedoeld voor gebruik op privé-toestellen.

## Features

- **Resultaten-grid**: een "Grid"-knop op de Resultaten-pagina opent een overlay met percentages per vak per periode, totaalrijen en een samenvattingsweergave van alle periodes.
- **Cijfertrend**: grafiek per vak met al je scores chronologisch, gemiddeldenlijn en schoolkleuren.
- **Puntentotalen**: automatische totalen bij je punten in de Grades-pagina (grid- en lijstweergave).
- **Percentage naast elke score** in de puntenlijst.
- **Genius-widget op de startpagina**: snelkoppelingen + gemiddelde per vak (aan/uit te zetten).
- **Schoolkleuren**: groen/geel/rood volgens zelf in te stellen drempels en kleuren.
- **Donkere modus**: echte donkere thema's per element (geen kleurinverter).
- **Aanpasbaar uiterlijk**: navigatiebalkleur, achtergrondkleur en eigen profielfoto.

## Privacy

- **100% lokaal.** Alle verwerking gebeurt in de browser op het eigen toestel.
- **Geen externe requests** behalve de Smartschool-pagina's zelf; de resultaten worden opgehaald via dezelfde interne API die de Resultaten-pagina gebruikt, met de bestaande sessie.
- **Geen tracking, geen analytics, geen accounts, geen dataverzameling.**

## Installeren (testen in developer mode)

1. Open `chrome://extensions` in Chrome.
2. Zet "Developer mode" (rechtsboven) aan.
3. Klik "Load unpacked" en kies de map met `manifest.json`.
4. Ga naar je Smartschool-Resultaten-pagina en klik op "Grid".

## Publiceren naar de Chrome Web Store

1. Maak een zip van de extensiemap (selecteer de bestanden, niet de bovenliggende map).
2. Registreer als [Chrome Web Store-ontwikkelaar](https://chrome.google.com/webstore/devconsole) (eenmalige fee $5).
3. Upload de zip, vul de beschrijving in en voeg de verplichte privacyverklaring toe (er worden geen gebruikersgegevens verzameld).
4. Verstuur voor review; goedkeuring duurt doorgaans enkele dagen.

## Structuur

```
manifest.json            Manifest V3
src/content/results.js  Grid-overlay + totalen + trendgrafiek op Resultaten
src/content/grades.js    Totalen + percentages op Grades
src/content/homepage.js  Genius-widget op de startpagina
src/content/theme.js/.css  Donkere modus + kleuren + profielfoto
src/options/             Instellingenmenu
```

## Licentie

MIT
