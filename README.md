# OutSmart

An independent, privacy-first browser extension that makes Smartschool more useful for students.

> **Unofficial.** This extension is not made by, affiliated with, or endorsed by Smartschool or Cegeka. Intended for use on personal devices.

## Features

- **Results grid**: a button (with logo) on the Results page opens an overlay with percentages per course per period, total rows, and a summary view of all periods.
- **Score trends**: a chart per course with all your scores in chronological order, an average line, and school colors.
- **Grade totals**: automatic totals for your grades on the Grades page (both grid and list view).
- **Percentage next to every score**, in the school colors.
- **School colors**: green/yellow/red based on configurable thresholds and colors.
- **Dark mode**: a real per-element dark theme, including automatic detection of blocks that stayed light.
- **Customizable appearance**: navigation bar color, page background color, and your own profile picture.

## Privacy

- **100% local.** All processing happens in the browser on your own device.
- **No external requests** other than the Smartschool pages themselves; results are fetched through the same internal API the Results page uses, with your existing session.
- **No tracking, no analytics, no accounts, no data collection.**

## Installing (testing in developer mode)

1. Open `chrome://extensions` in Chrome.
2. Enable "Developer mode" (top right).
3. Click "Load unpacked" and select the folder containing `manifest.json`.
4. Go to your Smartschool Results page and click the OutSmart logo.

## Publishing to the Chrome Web Store

1. Zip the extension folder (select the files, not the parent folder around them).
2. Register as a [Chrome Web Store developer](https://chrome.google.com/webstore/devconsole) (one-time $5 fee).
3. Upload the zip, fill in the listing, and add the required privacy disclosure (no user data is collected).
4. Submit for review; approval usually takes a few days.

## Structure

```
manifest.json            Manifest V3
src/content/results.js   Grid overlay + totals + trend chart on Results
src/content/grades.js    Totals + percentages on Grades
src/content/theme.js/.css  Dark mode + colors + profile picture
src/options/             Settings menu (Dutch UI)
```

## License

MIT
