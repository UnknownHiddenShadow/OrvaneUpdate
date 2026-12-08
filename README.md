# Orvane Launcher

Electron-based Minecraft launcher for Windows.

## Run from source
```bash
npm install
npm start
```

## Build Windows executables
```bash
npm run dist
```

## Notes
- The renderer uses `renderer/assets/orvane-minecraft-background.png` as the launcher background.
- Vanilla, Fabric, and Forge version installation are handled by the existing launcher implementation.
- Offline usernames must be 1–16 characters and contain only A–Z, a–z, 0–9, or underscore.
- Java detection runs the selected Java executable with `-version` (this is a Java runtime detection command, not an installer switch). Minecraft version metadata determines the required Java major version. For Minecraft 1.20.1, the metadata should select Java 17.
- If Java is missing, install a compatible Java runtime separately and select its `java.exe` in Settings. This project does not currently bundle an automatic Java installer.
- Microsoft authentication is not implemented yet. The account UI marks it as unavailable rather than pretending an offline profile is a Microsoft account. Proper Microsoft sign-in requires an OAuth application registration and the Microsoft/Xbox/Minecraft authentication flow.
- OptiFine is listed as a planned loader but its installer/integration is not implemented yet.
- Minecraft is a trademark of Mojang AB. Orvane is not an official Minecraft product and is not affiliated with Mojang or Microsoft.


## Modrinth content manager
Orvane includes a Modrinth-powered content browser and local modpack profiles. Profiles store mods, resource packs, shader packs, worlds, and config in separate folders under Electron's userData/profiles directory. Mod and pack downloads are filtered against the selected profile's Minecraft version and loader. The current implementation manages content files; profile-aware game launching, automatic loader installation, world archive extraction, modpack import/export, and CurseForge integration remain future work.


## Current UI refresh (December 2026)

The renderer now uses a turquoise/cyan accent palette, a refreshed glass-style layout, direction-aware sidebar placement for Persian (RTL) and English (LTR), and a reorganized navigation structure. Account Management is labeled **Account**. Dedicated navigation entries now open the existing profile content manager for Mods, Modpacks, Resource Packs, Shader Packs, and Worlds. A Screenshots page opens the configured Minecraft screenshots folder. The Updates page checks the configured GitHub Releases repository and links to the release download when a newer version exists.

**Update limitation:** this release-check flow does not silently download or replace the running launcher. It directs the user to the GitHub release page. A safe self-updater still needs a packaged update mechanism and release asset strategy. Microsoft authentication, OptiFine installation, and Modpack ZIP export are not implemented in this build.
