# Simian Survival

On Windows, run Play Simian Survival.cmd to open the game in a standalone Chrome window. Keep the server terminal open while playing. Click the game to capture the mouse and press Escape to release it.

Requires Node.js with npm and Google Chrome. Dependencies are installed locally. To restore them on a fresh machine, run npm ci here.

- npm start opens Chrome and starts or reuses the local game server.
- npm run dev starts the server only at http://127.0.0.1:5191/
- Visit http://127.0.0.1:5191/primates.html for the model viewer.
- npm test runs the browser tests with the server running.
- npm run build builds both pages into dist.

## Traversal

Z, X, C and V select capuchin, silverback, orangutan and chimpanzee. Press M to toggle the map.

Climb the tree ahead with E and W. On its right branch press Q to hang, hold Shift and pump A/D, then press Space while moving right to release. The hands reach automatically during swing jumps. For ordinary jumps use E to reach. W pulls up and E releases a grip. F picks up a nearby item. Press E to eat, F again to drop, or left-click to throw. Loose items disappear after 30 seconds.

## Survival skills

Use 1 to dash or 2 for a long leap from solid ground. Press 3 to accelerate climbing for six seconds and 4 to track ripe fruit. Press 5 to defecate at a cost of 5 food. Eating poo adds 2 food but poisons you for 12 seconds. Hover a skill with the mouse unlocked to see costs and cooldowns.

Press F at the water’s edge to scoop and drink 10 water. Figs restore 24 food and 17 stamina. Meat restores 32 food, grubs 8 and beetles 6. Hard landings and empty reserves cost health. Exhaustion returns you to the starting grove.

## Troops and growth

Press M to see the ten regions and eight home ranges. Dashed circles mark troop territory, large dots mark leaders and red dots mark fighters. Each troop starts with four relatives. Older members guide the troop, slow down for youngsters and defend the territory. Youngsters seek safety when fighting starts.

Each playable species grows from infant to juvenile at 25%, subadult at 65% and adult at 100%. Reaching adulthood takes 48 hours of active simulation. Progress saves locally for each species every ten seconds, on switching and on leaving the page. Wild troops grow during play and reset on reload.

With the mouse captured and hands empty, left-click or press R to strike a nearby simian on the ground. A strike costs 6 stamina. Face the target through the wind-up. Carrying food changes left-click to throw. Wild adults can retaliate. Leave their territory to break contact.
