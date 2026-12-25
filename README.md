# Badminton Queue

The SCaPT club app. Sign up for weekly badminton, pickleball and volleyball sessions, check in at the venue, share courts fairly through one queue, and register for tournaments. One Expo codebase runs on iOS, Android and the web.

There is no server yet. A mock backend keeps sample data on the device, and logins and push notifications are simulated.

The briefs are in [docs/plan-v1.md](docs/plan-v1.md) (the queue) and [docs/plan-v2.md](docs/plan-v2.md) (sports, login, tournaments and the home page).

## Run it

```sh
npm install
npm start          # then press w for web, or scan the code with Expo Go
npm test           # queue, sign-up, tournament and permission rules
npm run typecheck
npm run lint
```

Sign in with a sample account on the login screen; any password works for the sample emails (for example `alex.chen@example.com`, or `dana.ortiz@example.com` for the organizer).

The **Demo** button switches between the member app, kiosk and organizer tools, and simulates other players. In a browser, open the kiosk in a second tab to see both update together. If the sample session has ended, choose **Reset sample data**.

## Queue rules

Badminton and pickleball use the queue. Volleyball has sign-up and check-in only for now.

- One queue feeds every court. Groups of four are open for anyone to join.
- A free court calls the first full group. Any of its players, or the kiosk, starts the game.
- A short group is passed over but keeps its place. After it is skipped twice, players from the next finished game fill it, chosen at random.
- A called group that hasn't started after 3 minutes can be skipped. It drops one place.
- Any player in a game, or the kiosk, ends it. The group then rejoins at the back together.
- Leaving a group opens a spot; the others keep their place.
- When singles is allowed, a pair can opt in and keep its turn. Afterwards it rejoins as a pair.
- A court closed mid-game finishes that game first.

The limits are constants at the top of `src/domain/queue.ts`.

## Code layout

| Folder | What it holds |
| --- | --- |
| `src/domain` | All rules, as plain TypeScript with no React or storage. `commands.ts` is the only way state changes, and checks permissions. `sports.ts` holds what differs per sport. |
| `src/backend` | The `Backend` interface, the mock behind it, and sample data. |
| `src/state` | Connects the backend to React. |
| `src/ui` | Shared components and theme. `src/ui/home` holds the home page's blocks. |
| `src/app` | Screens (Expo Router): `/login`, `/`, `/session/[id]`, `/tournament/[id]`, `/kiosk/[id]`, `/organizer`. |

## Connecting a real backend

1. Implement `Backend` from `src/backend/backend.ts`, including `signIn`, and export it from `src/backend/index.ts`.
2. Run `applyCommand` on the server so rules are enforced there. Work out the actor from the login; never trust the one the app sends.
3. Process one command at a time per session, so two people can't take the same spot.
4. Send push notifications when a group is called, replacing the simulation in `src/ui/CallAlerts.tsx`.
5. Remove `DemoPanel` and the `demo` export.

## Not decided yet

- How people become members: open registration, approval or invitation.
- Payments, which are deliberately left out.
