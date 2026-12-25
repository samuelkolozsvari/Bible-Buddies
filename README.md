# Muki

A co-op party game for 2 to 8 players. One computer shows the game, and every phone on the same wifi is a controller.
Six levels, all of them about doing things together: pushing, singing at the same moment, balancing, and sharing secrets.

![Lobby with the QR code that phones scan](docs/lobby.jpg)

| | |
|---|---|
| ![Wake the Garden](docs/garden.jpg) | ![The Lazy Gourd](docs/gourd.jpg) |
| ![Leaf Raft](docs/raft.jpg) | ![Raise the Moon](docs/moon.jpg) |

<img src="docs/phone.jpg" width="240" alt="The phone controller, showing a secret turn number">

## Download

Get it from [Releases](https://github.com/samuelkolozsvari/Muki/releases/latest):

- Mac with Apple chip: `Muki-1.0.0-arm64.dmg`
- Mac with Intel chip: `Muki-1.0.0.dmg`
- Windows: `Muki.Setup.1.0.0.exe`, or `Muki-1.0.0-win.zip` to run without installing

The apps are not signed with a paid developer certificate, so the system warns the first time. On a Mac, allow Muki in
System Settings > Privacy & Security. On Windows, choose "More info", then "Run anyway".

## Play

1. Open Muki on the computer (macOS or Windows). If the system asks about incoming connections, allow them.
2. Scan the QR code with each phone, or type the address under it into the phone's browser.
3. With 2 or more players in, press START on any phone.

Phones have left, right, JUMP and SING. You can stand on each other's heads.

Keys on the computer: `Enter` start, `1`-`6` pick a level, `R` restart the level, `Esc` lobby, `F` full screen.

If phones cannot open the page: check that they are on the same wifi (not a guest network, which often blocks devices
from reaching each other) and that the firewall allows Muki on private networks.

## Develop

```bash
npm install
npm start          # the desktop app
npm run server     # without Electron: big screen at http://localhost:4747/host
npm test           # bots finish every level with 2 to 8 players
npm run dist:mac   # dist/mac/*.dmg
npm run dist:win   # dist/win/*.exe and *.zip
```

| file | what it does |
|---|---|
| `server.js` | web pages, QR code, relays phone input to the big screen |
| `public/game.js` | movement and levels, no drawing |
| `public/art.js` | everything painted |
| `public/host.js` | the big screen |
| `public/phone.js` | the controller |

The art style is inspired by [ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase) (MIT). The drawing
code and characters are Muki's own.
