# Contraption Canyon

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/MAO55555/physics-sandbox-game-20261129/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/MAO55555/physics-sandbox-game-20261129/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

> An original 2D physics sandbox built from scratch for the **make.fun** bounty [best-physics-sandbox-game-20261129-0300](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).

**Contraption Canyon** is an original 2D rigid-body physics sandbox and engineering puzzle game built entirely from scratch in vanilla JavaScript and HTML5 `<canvas>`, with zero external libraries or dependencies.

Design, build, and test bridges, catapults, rocket rovers, wrecking cranes, and demolition rigs against treacherous canyon chasms and fortified structures. Watch your builds flex under strain, snap under overload, or soar gracefully across gaps!

---

## Features

- **Custom 2D Rigid-Body Physics Engine**:
  - Impulse-based sequential impulse contact solver with normal restitution and Coulomb tangent friction.
  - Multi-substep simulation (6 substeps per 60Hz frame = 360Hz precision) with Baumgarte position stabilization for rock-solid joints and stacking.
  - Rigid body primitives: circles and oriented bounding boxes (OBB) with SAT collision detection and contact manifold clipping.
  - Rigid body sleeping optimization for resting contacts.
- **Dynamic Structural Joints & Stress Visualization**:
  - Revolute (pin & motorized) joints, weld joints, and damped spring/suspension cables.
  - Real-time stress color coding on joints shifting dynamically from green (low stress) to amber (moderate) to vibrant red (near breaking point).
  - Joint failure thresholds: overstressed joints snap realistically, triggering progressive collapses.
- **Procedural Material Shaders**:
  - **Wood**: Amber grain planks with structural end fasteners, lightweight and snap-prone.
  - **Steel**: Industrial riveted lattice trusses with heavy structural strength.
  - **Stone**: Dense granite masonry blocks for counterweights and foundations.
  - **Rubber**: Deep-tread tires with alloy wheels and high friction.
  - **Glass**: Translucent cyan panels with diagonal reflection sheen that shatter into shards upon hard impact.
  - **TNT**: High-explosive crates with danger striping that detonate radially with bright shockwave rings and fireball sparks.
- **Procedural WebAudio Sound Engine**:
  - 100% synthesized procedural sound effects created via the WebAudio API without external audio files.
  - Authentic wood snaps, metal clangs, glass shatters, explosive booms, motor whirs, thruster roars, and fanfare jingles.
- **Two Game Modes**:
  - **Free Sandbox**: Unlimited budget, open build envelope, and every tool unlocked for unconstrained experimentation.
  - **Handcrafted Challenges**: 6 engineering puzzles with specific budgets, restricted toolsets, goal zones, and 1 to 3 star ratings.
- **Rich Construction Interface**:
  - Grid snap, joint node snapping, length & cost tooltips, live ghost beam preview.
  - Full keyboard shortcuts, undo stack, part deletion, and persistent save data via `localStorage`.

---

## Controls

### Construction Mode
| Action | Key / Mouse |
|---|---|
| Draw Beams / Place Parts | **Left Click & Drag** |
| Select Tool (1–9) | **1**: Wood Plank, **2**: Steel Girder, **3**: Stone Block, **4**: Free Wheel, **5**: Motor Wheel, **6**: Spring Cable, **7**: Rocket Engine, **8**: TNT Crate, **9**: Iron Ball |
| Delete Tool | **X** or **Del** (or **Right Click** any part) |
| Undo Last Action | **Z** or **Ctrl+Z** |
| Clear All Parts | **C** |
| Toggle Grid Snap | **G** |
| Start Simulation (Play) | **Space** or **Play Button** |

### Simulation (Play) Mode
| Action | Key |
|---|---|
| Drive Motor Wheels | **A / D** or **Left / Right Arrow Keys** |
| Fire Rocket Thrusters | **W** or **Up Arrow Key** |
| Pause / Resume | **Space** |
| Reset to Construction | **R** |
| Toggle Sound Mute | **M** |

---

## Parts & Materials

| Part | Material | Description | Cost |
|---|---|---|---|
| **Wood Plank** | Wood | Lightweight structural beam; flexible but snaps under high tensile force. | $20 |
| **Steel Girder** | Steel | Heavy riveted lattice girder; high breaking threshold and high stiffness. | $45 |
| **Stone Block** | Stone | Solid granite block; heavy mass ideal for weights, counterweights, and pillars. | $35 |
| **Free Wheel** | Rubber | Smooth-rolling rubber tire with a low-friction revolute bearing. | $30 |
| **Motor Wheel** | Rubber | Torque-driven motorized wheel powered by player controls (A/D or Arrows). | $70 |
| **Spring Cable** | Spring | Damped elastic cable; functions as vehicle suspension or suspension bridge support. | $30 |
| **Rocket Engine** | Steel | High-thrust thruster engine activated by player controls (W or Up Arrow). | $85 |
| **TNT Crate** | Explosive | Demolition charge detonating from high-speed impact or radial pressure. | $75 |
| **Iron Ball** | Steel | Heavy polished steel sphere for wrecking balls, projectiles, and pendulums. | $40 |

---

## Challenge Levels

1. **Level 1: Canyon Crossing** (Bridge Building)
   - Construct a stable bridge across a 360-pixel canyon gorge for a loaded supply cart to reach the flag.
2. **Level 2: Topple the Tower** (Demolition / Siege)
   - Build a catapult, battering ram rover, or missile to collapse a multi-tier stone, wood, and glass tower below the demolition line.
3. **Level 3: Rocket Jumper** (Vehicle Engineering)
   - Engineer a rocket-assisted rover to leap across a wide chasm and stick the landing on the opposite cliff.
4. **Level 4: Heavy Haul Bridge** (Heavy Structural Engineering)
   - Span a deep ravine with a reinforced truss bridge strong enough to carry a 20-ton freight cargo vehicle.
5. **Level 5: Demolition Zone** (Controlled Demolition)
   - Use a strictly limited budget of TNT explosive charges to bring down a fortified structure below the target height.
6. **Level 6: Cliff Climber** (All-Terrain Vehicles)
   - Build a multi-axle, high-traction crawler capable of climbing steep rocky switchback terraces.

---

## Running Locally

The game runs as plain static files in any modern desktop browser with no build tools or package managers required.

To run the local server:
```bash
node serve.ts --port 8771
```
Then navigate to:
```
http://localhost:8771
```

---

## Screenshot Generation

The game includes deterministic, scripted screenshot scenes powered by the built-in query system in `game/src/shots.js`. Each scene initializes reproducible geometry, applies physics steps with a seeded PRNG, freezes the frame, and renders the HUD.

Configured in `shots.json`:
- `1-collapse.jpg` (`?shot=collapse&seed=1`): Multi-tier tower mid-collapse with shockwave rings, shattering glass, wood splinters, and an airborne rocket ram.
- `2-build.jpg` (`?shot=build&seed=1`): Construction mode showing the full toolbar, grid snap points, ghost beam preview, and dimension badge.
- `3-flight.jpg` (`?shot=flight&seed=1`): Player-built rocket rover in mid-flight trajectory across the chasm with flame plumes.
- `4-result.jpg` (`?shot=result&seed=1`): Victory Level Complete modal card with 3 stars, budget stats, and completion time.

To capture screenshots headlessly:
```bash
google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --window-size=1280,720 --screenshot=/tmp/shot.png "http://localhost:8771/?shot=collapse&seed=1"
```

---

## Technical Details

- **Zero External Dependencies**: Pure vanilla JavaScript (ES modules) and HTML5 `<canvas>`.
- **Zero Network Calls**: Runs 100% offline; no external fonts, no CDNs, no external sound assets.
- **Deterministic Simulation**: Fixed physics timestep ($dt = 1/60$s) and seeded PRNG ensure exact reproducibility across machines.

---

## License

MIT License. See [LICENSE](LICENSE) for details.
