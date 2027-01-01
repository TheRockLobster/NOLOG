# NOLOG — Nuclear Option Logistics

Experimental v0.4.0 browser MFD logistics extension for the game Nuclear Option. This project complements [NOXMFD-NOLOG](https://github.com/TheRockLobster/NOXMFD-NOLOG), a modified host based on [NOXMFD 0.94.4](https://github.com/roke77/NOXMFD/tree/0.94.4). It is not an official game or upstream release.

## Features

- Friendly base status, operational/damaged facility counts, and provisional supply information in single-player.
- Full-area touch map with compact split-screen layouts and matching MFD controls.
- Multiplayer is experimental, read-only, and limited to friendly icons already exposed by the player's native in-game map. Exact stock levels are unavailable in this mode; missing fields are unknown, not zero. Open the in-game map if its icons have not populated. Test in a private or explicitly mod-permitted session first. Official server compatibility is not established.

## Build and installation

Build from this directory with `dotnet build -c Release`. If your game location differs from the default, pass `-p:GameDir="<installed game directory>"`. The installed game's libraries and the matching NOXMFD-NOLOG host are required; the project references them without redistributing them. Close the game before installing. Back up the existing host DLL, replace it with the matching fork build, then install `NOXMFD.Logistics.dll` as a separate BepInEx plugin. Do not load the original and forked host DLLs together.

Use `node page.test.cjs` for UI tests. In-game validation remains necessary.

## Credits and dependencies

- [NOXMFD](https://github.com/roke77/NOXMFD), pinned upstream commit `d48eba2`, MIT.
- [NoMapAirbases](https://github.com/NiJeTi/NoMapAirbases), reference commit `3838427`, MIT (facility status approach).

Third-party MIT notices are preserved in `THIRD_PARTY_NOTICES.txt`. No commercial game libraries, captured data, or compiled binaries are included. No separate license for the original NOLOG contributions has been selected yet.
