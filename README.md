# NOXMFD Logistics (0.1.0 experimental)

Read-only Nuclear Option game UI extension for NO XMFD 0.94.4. Local project on the PC containing the game; no public fork or upstream changes. The `NOXMFD-upstream` and `NoMapAirbases-reference` sibling clones are MIT-licensed source references, pinned to d48eba2 and 3838427. No game DLLs are redistributed.

First pass: friendly-only bases, game map background, working/total facilities, damaged/disabled buildings, hangar/pad counts, attached operational ammo storage and sampled refuel-service status. Map uses the same game-generated image endpoint as XMFD and maps global positions against map extents. It intentionally has no game commands. A missing data field is unknown, not zero. Percent under 35% is a UI screening threshold only. Ammo and fuel readings are provisional until compared with the game UI; fuel stocks may not be modeled by the game. Exact engineering vehicle assignment/progress is deferred until verified.

Build from the extension directory: `dotnet build -c Release`. The project references already-installed game libraries and does not copy itself into the game. For a later controlled in-game test, install only the output DLL, do not overwrite existing XMFD or companion mods. Test offline/single-player first: normal base, heavily damaged base, destroyed base, low-stock vs full storage, game exit/mission change, captured base no longer friendly, tablet touch, portrait/landscape, stale-data state. Experimental v0.1.0 intentionally publishes no logistics data in multiplayer. No official multiplayer permission assumed.

References: https://github.com/roke77/NOXMFD/blob/0.94.4/EXTENSIONS.md; https://github.com/NiJeTi/NoMapAirbases (facility status approach).

## 0.4.0 experimental multiplayer mirror
The MP path is read-only and limited to friendly icons already present on the player's native game map with a resolved local faction. It does not query the full mission airbase registry or stock levels in MP, and never invokes a logistics navigation command. Unknown or absent facilities and supplies are not zeros. Open the native map if the game has not populated the icons. Test on a private or explicitly mod-permitted session first; official-server compatibility is not established.
