# Simian Survival

On Windows, run Play Simian Survival.cmd to open the game in a standalone Chrome window. Click the game to capture the mouse and press Escape to release it.

Requires Node.js with npm and Google Chrome. Dependencies are installed locally. To restore them on a fresh machine, run npm ci here.

- npm start opens the hosted game in Chrome.
- npm run dev starts the Vite test server at http://127.0.0.1:5191/
- Visit http://127.0.0.1:5191/primates.html for the model viewer.
- npm test runs the roster, socket and browser tests with Vite running.
- npm run build builds both pages into dist.

## Traversal

Press M to toggle the map.

Climb the tree ahead with E and W. On its right branch press Q to hang, hold Shift and pump A/D, then press Space while moving right to release. The hands reach automatically during swing jumps. For ordinary jumps use E to reach. W pulls up and E releases a grip. F picks up a nearby item. Press E to eat, F again to drop, or left-click to throw. Loose items disappear after 30 seconds.

## Survival skills

Use 1 to dash or 2 for a long leap from solid ground. Press 3 to accelerate climbing for six seconds and 4 to track ripe fruit. Press 5 to defecate at a cost of 5 food. Eating poo adds 2 food but poisons you for 12 seconds. Hover a skill with the mouse unlocked to see costs and cooldowns.

Press F at the water’s edge to scoop and drink 10 water. Figs restore 24 food and 17 stamina. Meat restores 32 food, grubs 8 and beetles 6. Hard landings and empty reserves cost health. Exhaustion returns you to the starting grove.

## Troops and growth

Press M to see the ten regions and eight home ranges. Dashed circles mark troop territory, large dots mark leaders and red dots mark fighters. Each troop starts with four relatives. Older members guide the troop, slow down for youngsters and defend the territory. Youngsters seek safety when fighting starts.

Each playable species grows from infant to juvenile at 25%, subadult at 65% and adult at 100%. Reaching adulthood takes 48 hours of active simulation. Each named character grows independently during online play.

With the mouse captured and hands empty, left-click or press R to strike a nearby simian on the ground. A strike costs 6 stamina. Face the target through the wind-up. Carrying food changes left-click to throw. Wild adults can retaliate. Leave their territory to break contact.

## Shared forest

Use [Play online](https://simian-survival.netlify.app/?join) to register and confirm your email. Escape releases the mouse. Use Leave to return to the account menu. Choose Your characters to play another character. Each account has five slots and each character has a permanent species. Existing accounts name their original character on first entry. Names are unique within the account. No offline world runs.

Netlify builds main with npm run build. Only /world/* reaches the single Netlify Server instance. The multiplayer client uses one same-origin WebSocket at /world/play and no gameplay HTTP polling. The server verifies Identity before joining, simulates movement and combat at 30 Hz, and sends compressed snapshots at 10 Hz with a 32-unit player visibility radius. The server accepts 128 accounts. GET /world/status reports initialization and population.

Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in production Functions scope only. Growth, species, ground position, survival stats and skill cooldowns checkpoint approximately every 30 seconds and at disconnect. Tree grips, carried items, wildlife and loose drops are session state. A server restart can lose the last partial checkpoint and resets the forest. Deployments can briefly overlap.

Run node multiplayer.test.mjs for the 100-socket local test. With the dev server running, node online.test.mjs checks replication in two Chrome sessions. Both use isolated in-memory test accounts.

## Development playtest

Run npm run playtest and visit http://127.0.0.1:5193/ for an isolated WebSocket world with in-memory characters. Use ?player=2 in a separate browser profile for a second local account. Restarting the test server clears these saves. No Identity, Turso or hosted services are used here. The standalone launcher continues to point to production.

Press B to open the Skill Book. Dash and Defecate are innate. Learn Long Leap, Tree Rush, Fruit Sense and four passive abilities with Knowledge earned from quests, first visits, foraging and a rotating ten-minute event. Character deletion on the roster requires typing the name or DELETE for an unnamed legacy character.

With the playtest server freshly started, node playtest.test.mjs uses temporary player 9 to test foraging, learning, reconnecting and deletion. node young.test.mjs renders the four age comparisons. Run npm test with npm run dev on port 5191 for delayed input, progression, roster, 100-client and two-browser checks.
