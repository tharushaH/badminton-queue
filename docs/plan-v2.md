# Plan: second iteration

Builds on [plan-v1.md](plan-v1.md). Everything there still applies unless this file changes it.

The club is SCaPT (Sri Lankan Canadian Professionals for Techno-Culture). It runs more than badminton, and it holds tournaments.

## What changes from the first iteration

- **More sports.** Badminton, pickleball and volleyball. Plan v1 said badminton only.
- **A real login screen.** Members sign in with email and password. The backend is still mocked, with sample accounts.
- **Tournaments.** New. Members can see upcoming tournaments and register for them.
- **A clearer home page**, built for members of every age, including older members.
- **Club branding**, used lightly.

## Sports

- Every session belongs to one sport, chosen when the organizer creates the weekly series. It can't be changed afterwards; create a new series instead.
- Badminton and pickleball work exactly like v1: one queue of groups of four, singles optional, 3 to 6 courts. Pickleball courts are drawn with pickleball markings (the non-volley zone).
- Volleyball has sign-ups, waitlists and check-in, but no court queue in this iteration. It runs 1 to 3 courts, with a suggested cap of 14 players per court. The kiosk shows who has checked in and who is still expected.
- One login covers every sport. The home page has a sport filter, with all sports shown by default.

## Login

- A sign-in screen with email and password, and quick buttons for sample accounts. The mock accepts any password for a sample email.
- Sign-in goes through the `Backend` interface, so a real server can replace it.
- The device remembers who is signed in. Signing out returns to the login screen.
- Every screen except the kiosk needs someone signed in. The kiosk is a shared venue computer and is not tied to a person.

## Home page

Designed so that older members can use it comfortably, on a phone or a computer.

- Large text (18 pt body at least), large tap targets (52 pt at least), and plain words rather than colour or icons alone. Weekday names are written out ("Saturday", not "Tmrw").
- One column, read top to bottom, on every screen size. Two columns side by side were tried and dropped: the eye jumped between them. On a computer the column widens to 960 pt; on a phone it fills the screen.
- Built from separate blocks, each with a clear heading:
  1. **Your next session**: the member's own next confirmed session, with real buttons ("Check in now", "See details", or "Go to the queue" once checked in). Says "Happening now" while it's on.
  2. **Find something to play**, as two numbered steps:
     - **1 Choose a sport**: four large buttons (All sports, Badminton, Pickleball, Volleyball). The chosen one is filled dark and ticked. Two by two on a phone, one row on a computer.
     - **2 Choose a day**: the next seven days as large buttons, each saying how many things are on. "Later" pages ahead a week at a time, up to 13 weeks.
     - **Show calendar** swaps the seven days for a month calendar. Each day shows its events: names on a computer, coloured dots on a phone (square for tournaments) with a key underneath. Days from the months either side fill the first and last weeks, faded with a dashed edge; picking one moves to that month. Alternate weeks are lightly tinted so a row is easy to follow. Weeks already over are hidden.
  3. **On [day]**: the sessions and tournaments on the chosen day, in a green-topped block. A session still running from last night counts as today's.
  4. **Tournaments**: every upcoming tournament for the chosen sport, in a gold-topped block so it can't be mistaken for the day's list.
- Every card is one large link to its details. It has no button of its own, because a button inside a clickable card suggests the rest isn't clickable. It shows the name, sport, venue and a status in words ("3 spots left", "You're signed up") on the left, the time on the right, and ends with "See details ›".
- Anything clickable changes when the pointer is over it (tinted, with a green outline), and keyboard users get a clear focus ring. What's selected is filled, not just outlined.
- Organizers get an extra block linking to the organizer tools.

## Tournaments

This iteration:

- Organizers set up a tournament with sport, name, venue, date and time, length, format (singles, doubles or teams), a player cap, a registration deadline and a description. There's no screen for this yet; the sample data creates them through the same command.
- Members register on their own, even for doubles and teams. Organizers form pairs and teams.
- Registration closes at the deadline, or earlier when the cap is reached. There is no tournament waitlist.
- Members can withdraw at any time before the tournament starts. A withdrawal frees the spot.
- Tournaments appear on the home page in their own block, and on their day in the day picker and calendar. Organizers see them in the organizer tools, with how many people have registered.

Next iteration:

- Organizer screens to create, edit and cancel tournaments.
- Forming pairs and teams, generating the draw (pools and knockout), and entering scores.
- A results page members can follow on the day.

## Branding

- The SCaPT logo appears on the login screen and in the home page header.
- Its colours (maple red and lion gold) are accents only: a thin red and gold band under headers, each sport's colour dot, the gold edge on tournament cards, and the red "Happening now" marker.
- Court green stays the main colour. Shuttlecock yellow is still reserved for "you're being called".
- Sport colours: badminton is court green, pickleball is lion gold, volleyball is maple red.

## Sample data

The mock backend seeds, relative to today:

- Six weekly series across the three sports, spread over the next seven days: three badminton, one pickleball and two volleyball. One is happening now, one is full with a waitlist, and one is a smaller volleyball league.
- Four tournaments: a full badminton singles final within the week, a badminton doubles open in about three weeks, a pickleball doubles event in about five weeks, and a volleyball teams cup in about seven weeks.
- 42 members with sign-in emails, and one organizer.

Saved data from the first iteration is replaced with the new sample data the first time the app opens.

## Tests to add

- Volleyball sessions accept check-in but refuse queue actions.
- Court limits depend on the sport, and a series keeps its sport.
- Tournament registration stops at the cap and at the deadline, and a withdrawal frees a spot.
- Members can only register themselves. The kiosk can't register anyone, and only organizers create tournaments.
- The sample data builds without breaking a rule, at any time of day.

## Open questions

- Volleyball rotation: how teams are formed and rotated during a drop-in session.
- Doubles tournaments: should members be able to name their own partner?
- Should tournaments have a waitlist like sessions do?
- How people become members is still undecided. Payments are still out of scope.
