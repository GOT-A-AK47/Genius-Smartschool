# PuntenOverzicht

Een onafhankelijke, privacy-first browserextensie die Smartschool handiger maakt voor leerlingen.

> **Niet-officieel.** Deze extensie is niet gemaakt door, verbonden met of ondersteund door Smartschool of Cegeka.

## Features

- **Resultaten-grid**: een "Grid"-knop op de Resultaten-pagina opent een overzichtstabel met percentages per vak per periode, plus een totaalrij en een samenvattingsweergave van alle periodes.
- **Puntentotalen**: automatische totalen bij je punten in de Grades-pagina (zowel grid- als lijstweergave).
- **Donkere modus**: optionele dark mode op heel Smartschool.
- **Cijfertrend**: in de grid-weergave een "Trend"-tab met een grafiek per vak: alle scores chronologisch, gemiddeldenlijn en rode markering onder de drempel.
- **Lage-scoremarkering**: scores onder een zelf ingestelde drempel (standaard 50%) worden rood gemarkeerd.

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

1. Maak een zip van de extensiemap (de map met `manifest.json` — selecteer de bestanden, niet de bovenliggende map).
2. Registreer als [Chrome Web Store-ontwikkelaar](https://chrome.google.com/webstore/devconsole) (eenmalige fee $5).
3. Upload de zip, vul de beschrijving in en voeg de verplichte privacyverklaring toe (vermeld: er worden geen gebruikersgegevens verzameld).
4. Verstuur voor review; goedkeuring duurt doorgaans enkele dagen.
5. Na publicatie: deel de store-link met leerlingen. Op beheerde schoollaptops beslist de school-IT welke extensies toegelaten zijn — overleg met hen over het toestaan (allowlist) van de extensie.

## Structuur

```
manifest.json           Manifest V3
src/content/results.js  Grid-overzicht + totalen op Resultaten
src/content/grades.js   Totalen op Grades
src/content/theme.js/.css  Donkere modus
src/options/            Instellingen-popup
```

## Licentie

MIT
