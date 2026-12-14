# LevelUp System

<p align="center">
  <img src="docs/assets/levelup-readme-hero.svg" alt="LevelUp System: an offline-first fitness companion" width="900" />
</p>

<p align="center">
  <strong>Make the next workout easier to start.</strong><br />
  Beginner-friendly training, practical food tracking, and a private coach that can run on your device.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white" alt="Capacitor 8" />
  <img src="https://img.shields.io/badge/license-MIT-7CDA6B.svg" alt="MIT License" />
</p>

> **A local-first fitness prototype.** Your profile, logs, and coach history stay in this browser or on this device. There is no cloud account or sync service.

## Find your next step

| **Train** | **Fuel** | **Reflect** |
| --- | --- | --- |
| Beginner plans for home or gym, a weekly schedule, custom sessions, and workout history. | A searchable food catalog, meal log, and clear estimates for calories and macros. | XP, progress summaries, optional activity data, and a coach grounded in your saved context. |

## How the app fits together

```mermaid
flowchart LR
    Setup[Local profile] --> Home[Dashboard]
    Home --> Workout[Plan and log a workout]
    Home --> Food[Log food and activity]
    Home --> Coach[Chat with a coach]
    Coach --> Offline[Built-in offline coach]
    Coach -. optional .-> Qwen[On-device Qwen]
    Workout --> Progress[History and progress]
    Food --> Progress
    Settings[Settings] --> Backup[Export or restore backup]
    Settings --> Health[Optional read-only health sync]
```

## What you can do

### Build a training rhythm

- Pick **home** or **gym** equipment and choose training days.
- Start with beginner sessions or make your own workout.
- Choose a focus for each training day and keep recovery days in the schedule.
- Log exercises, sets, reps, weights, rest, and cardio time.
- Review past sessions, weekly activity, and body measurements.

### Keep food tracking practical

- Search the built-in food list, or add a custom entry.
- Log meals and review estimated calories, protein, and carbohydrates.
- Filter suggestions using your saved diet preference.
- Optionally record protein and creatine separately. Supplement tracking is limited to adult profiles.
- Use a food photo as a private reference while you search and confirm what to log. The app does not send the photo to its coach.

All nutrition totals and goals are estimates for personal tracking, not medical advice.

### Get coaching without a hosted AI account

Choose a coach for fitness, nutrition, study and career, money habits, relationships, or mindset. The built-in coach works offline using the app’s local logic and reference data.

An optional Qwen model can provide open-ended responses on-device:

| Platform | What to expect |
| --- | --- |
| **Web** | WebGPU is required. First-time setup downloads about 570 MB of model files and caches them in that browser. Use HTTPS or `localhost`; some devices may not have enough memory. |
| **Android** | The LiteRT model is about 347 MB. The Android build script downloads it; the model itself is excluded from Git. |
| **iOS** | The LiteRT model can be downloaded to the device from Settings. |

The built-in offline coach remains available if Qwen is unavailable or turned off. Coach messages and saved profile context are not sent to a hosted model.

### See activity and keep your data

- Sync read-only summaries from Apple Health or Health Connect on supported iOS and Android devices. The app requests steps, activity calories, workouts, and sleep; it does not request heart-rate data.
- Enter daily steps, exercise minutes, active calories, and sleep manually on the web.
- Track local XP, levels, goals, quests, and activity history.
- Export a JSON backup and restore it later. Importing a backup replaces the app’s local data on that device.

## A note about accounts and privacy

This is a **single-device prototype**, not an account-based service. The profile setup is local; there is no real authentication, server database, or cross-device sync. Clearing browser or app data can remove saved progress, so export a backup before clearing data or changing devices.

The optional Qwen model is downloaded from the network during setup, then runs locally. The cloud launch work that has not been implemented is documented in [`CLOUD_LAUNCH_PLAN.md`](CLOUD_LAUNCH_PLAN.md).

## Run it locally

**You’ll need:** Node.js 18+ and pnpm.

```bash
corepack enable
pnpm install
pnpm dev
```

Open [http://localhost:8080](http://localhost:8080).

Create a production web build and preview it:

```bash
pnpm build
pnpm preview
```

The web build is written to `dist/`. Configure a static host to serve `index.html` for app routes. Browser Qwen needs HTTPS in production or `localhost` during development.

## Build for mobile

### Android

Install Android Studio, the Android SDK, and a compatible Java development kit. Then run:

```bash
pnpm android:sync
pnpm android:open
```

`android:sync` fetches the optional ~347 MB Qwen model, builds the web app, and syncs the Capacitor project. To build a debug APK:

```bash
pnpm android:apk
```

### iOS

On macOS with Xcode installed:

```bash
pnpm install
pnpm build
npx cap sync ios
npx cap open ios
```

Run the project on a simulator or device from Xcode. The optional Qwen model is downloaded separately to the device.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Vite development server |
| `pnpm build` | Build the web app into `dist/` |
| `pnpm preview` | Preview the production build |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run unit tests with Vitest |
| `pnpm test:e2e` | Run browser tests with Playwright |
| `pnpm fetch:android-model` | Download the Android Qwen model |
| `pnpm android:sync` | Fetch the model, build web assets, and sync Android |
| `pnpm android:open` | Open the Android project |
| `pnpm android:apk` | Build a debug Android APK |

## Screens

| Path | Screen |
| --- | --- |
| `/` | Dashboard |
| `/onboarding` | Local profile setup |
| `/gym` | Training plans and workout tracking |
| `/nutrition` | Food and supplement tracking |
| `/profile` | Profile and training preferences |
| `/settings` | Theme, units, health access, coach setup, and backups |
| `/chat/:personaId` | Coach conversation |

The `/login`, `/habits`, `/growth`, and `/chats` routes currently redirect; they are not separate screens in this build.

## Under the hood

```text
src/
  components/  Shared UI and workout components
  contexts/    Local profile and XP state
  lib/         Storage, training, nutrition, health, and coach logic
  pages/       Dashboard, workouts, nutrition, profile, settings, and chat
android/       Capacitor Android project
ios/           Capacitor iOS project
public/        App icons and web manifest
docs/          Project documentation and README artwork
scripts/       Build support, including Android model download
```

**Built with:** React, TypeScript, Vite, Capacitor, Tailwind CSS, Radix UI, React Router, and local storage.

## License

MIT — see [`LICENSE`](LICENSE).

---

<p align="center"><strong>Start small. Keep the plan doable. Level up at your pace.</strong></p>
