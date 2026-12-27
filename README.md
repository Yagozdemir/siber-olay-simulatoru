# Cyber Incident Response Simulator

**[Play it in your browser](https://yagozdemir.github.io/siber-olay-simulatoru/)** · [Türkçe](README.tr.md)

![Night watch](docs/video-kapak.png)

[48-second demo video](docs/tanitim.mp4) (narrated in Turkish)

A browser training game. You are the security operator on night watch: read the alert and the logs, then **isolate**, **block** or **ignore** before time runs out.

## Features
- 3 scenarios: phishing email, suspicious sign-in attempt, signs of malware on a device
- Three difficulty levels: easy (5 alerts, 45 s), medium (7 alerts, 30 s), hard (9 alerts, 18 s); some alerts are deliberately harmless
- Network map and spread meter: wrong calls make the attack grow
- Follow-up incidents: a missed threat comes back as a new alert
- Score and timer; best score per scenario and level is kept in the browser
- Investigate before deciding: look up the address, ask the user, check history (each costs 5 s)
- No single clue gives the answer away; harmless alerts change order between runs; short guidance on the first game
- MITRE ATT&CK technique IDs on threat alerts; downloadable one-page HTML incident report
- Turkish and English; short alert sounds (can be muted)
- Playable with the keyboard (1, 2, 3; investigate with Q, W, E) and laid out for phones

## Run locally
Open `index.html` in a browser. No install or build step.

Tests (requires Node.js):

```
node --test
```

## Structure
| File | Purpose |
| --- | --- |
| `engine.js` | Score, timer and report logic |
| `scenarios.js` | Scenarios and explanations |
| `extras.js` | Investigation clues, MITRE IDs, English texts |
| `report.js` | Downloadable report |
| `i18n.js`, `sound.js` | Interface texts, sounds |
| `app.js` | Screen and interaction |
| `style.css` | Appearance |

## Limits
All data is fictional; there is no real attack code or organisation data. The scenarios have not been reviewed by a security professional.

## How it was built
Developed together with AI tools (Claude: logic and scenarios, Codex: visual design).
