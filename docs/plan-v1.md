# Plan: first iteration

The brief for the first version of the badminton queue app. Later iterations get their own file alongside this one.

Build a badminton queue app. Members sign up for weekly sessions run by organizers, check in when they arrive, and share the courts through one fair queue.

## Scope

- Production-style code with a mock backend. Do not connect a real one yet.
- One club only. Badminton only. 3 to 6 courts per session.
- No payments and no mention of price.
- How people become members is undecided. Use a mock login with sample accounts.

## Tech

- One Expo (React Native) codebase in TypeScript with Expo Router, for iOS, Android and web.
- Keep all rules in plain TypeScript with no UI or storage code, and cover them with unit tests.
- Put the mock behind a Backend interface so a real server can replace it without changing any screens.
- Send every state change through one command function that also checks permissions.
- Save data on the device. In a browser, keep open tabs in sync.

## Roles

- Member: acts only for themselves and their own group.
- Kiosk: a shared computer at the venue. Anyone can use it, with full control of that live session. It is not tied to a user.
- Organizer: signs in, and manages sessions and waitlists.

## Sessions and sign-up

- Sessions repeat weekly. The organizer sets name, venue, day, time, length, courts, player cap, how many days ahead sign-ups open, and a late-cancellation cutoff.
- Suggest a cap of 6 players per court.
- Edits and cancellations apply to this date only, or this date and all later ones. Edits keep existing sign-ups. Keep the same local time across daylight saving changes.
- Members sign up for each week separately.
- When a session is full, new sign-ups join a waitlist. The organizer picks who gets an open spot; never promote automatically.
- Members can cancel anytime before checking in. Flag cancellations made after the cutoff as late.

## Check-in

- Members with a confirmed spot tap a button in the app. It opens 15 minutes before the start.
- The kiosk or organizer can check people in or out, and add walk-in members or guests by name.

## Queue

- One queue feeds all courts. It is made up of groups of four, always open for anyone to join.
- After checking in, players join an open spot or start a new group at the back. A player can be in only one group at a time.
- When a court is free, call the first full group. Any player in it, or the kiosk, taps to start the game.
- Pass over a group with open spots, but keep its place in the queue.
- After a short group has been skipped twice, fill it with randomly chosen players from the next finished game. The rest of that game's players rejoin at the back as a short group.
- If a called group has not started after 3 minutes, it can be skipped. The next full group takes the court, and the skipped group drops one place.
- Any player in a game, an organizer or the kiosk can end it. There is no game timer.
- When a game ends, the same group rejoins at the back together.
- Anyone who leaves a group opens a spot. The others keep their place.

## Singles

- Off by default. The organizer or kiosk can allow it during a session.
- A group of exactly two can then opt in. It closes to others, keeps its turn, and rejoins as a pair after its game.
- Turning singles off returns waiting pairs to normal open groups.

## Kiosk

- Show every court and the queue, with a large call-out of the court number and player names when a group is called.
- Allow: start or end games, skip no-shows, reorder groups, move or swap players, check players in or out, allow singles, and open or close courts.
- A court closed mid-game finishes that game first.
- Ask for confirmation before checking someone out or closing a court.
- Players who are mid-game cannot be moved or swapped.

## Member app

- Session list, sign-up or waitlist, check-in, place in the queue, open groups to join, and who is on each court.
- When called, show a full-screen alert with the court number and partners. Simulate the push notification for now.

## Organizer tools

- Create, edit and cancel sessions. View sign-ups, the waitlist and late cancellations. Open the kiosk.

## Design

- Phone-first for members; wide layout for the kiosk, readable from across a gym.
- Draw courts with real badminton markings and the players' names in position.
- Court green as the main colour. Use bright yellow mainly for "you're being called".

## Demo panel

- Switch between member, kiosk and organizer views, and change the signed-in member.
- Simulate players arriving, called games starting and games finishing. Skip ahead 3 minutes. Reset the sample data.

## Tests to include

- With 21 players on 3 courts, the 21st player still gets to play.
- A long random session never loses a player or puts one in two groups.
- Members cannot act for others or end games they are not in.
- No-shows cannot be skipped before 3 minutes.
- Sign-ups past the cap go to the waitlist, and a freed spot stays open until the organizer fills it.

## Open questions

If a rule is unclear or two rules conflict, ask before choosing.
