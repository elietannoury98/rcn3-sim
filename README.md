# RC-N3 Sim

A plug-and-play mini GPS drone simulator for the **DJI RC-N3**, running entirely in your browser.

**Live:** https://elietannoury98.github.io/rcn3-sim/

## Use it

1. Open the page in **Chrome or Edge** (desktop).
2. Plug in the RC-N3 and turn it on.
3. Click **Connect RC-N3** and pick the **Protocol** port. Fly.

No DJI Assistant, no drivers to install, no Node.js, no setup. The page talks to the remote directly over USB (Web Serial) and remembers it for next time.

## What it adds

- Runs as a plain web page: no backend, no virtual gamepad.
- Camera wheel tilts proportionally and smoothly.
- Frame-rate independent flight feel with calmer, Normal-mode-style speeds.
- Cine / Normal / Sport buttons (the remote's C/N/S switch isn't sent to the PC).
- Lighter rendering so laptops stay cool, and a sidebar that fits any window height.

Tested with an RC-N3 on Windows in Edge.

## Credit

Fork of [pverhaert/DJI_RCNx_for_drone_simulators](https://github.com/pverhaert/DJI_RCNx_for_drone_simulators), which provides the original DJI protocol work and the drone simulator.
