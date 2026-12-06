// Browser-only DJI RC-N1/N2/N3 reader (Web Serial). Port of the Node backend's packet loop.
// Exposes pure helpers via module.exports for testing in Node.
(function (root) {
    const PING = Uint8Array.from([0x55, 0x0d, 0x04, 0x33, 0x0a, 0x06, 0xeb, 0x34, 0x40, 0x06, 0x01, 0x74, 0x24]);
    const cfg = { deadzone: 15, expo: { lx: 0.4, ly: 0.4, rx: 0.4, ry: 0.4 }, smoothing: 0.0, stickMode: 2, camThreshold: 6400 };

    const u16 = (b, o) => b[o] | (b[o + 1] << 8);

    // raw 364..1684 -> [-1, 1] with deadzone + cubic expo
    function stick(raw, expo) {
        const c = Math.max(364, Math.min(raw, 1684));
        const delta = c - 1024, maxDelta = 660;
        if (Math.abs(delta) <= cfg.deadzone) return 0;
        const n = delta > 0 ? (delta - cfg.deadzone) / (maxDelta - cfg.deadzone) : (delta + cfg.deadzone) / (maxDelta - cfg.deadzone);
        return (1 - expo) * n + expo * Math.pow(n, 3);
    }

    // Extract complete 38-byte measure packets from a growing byte array; returns {packets, rest}
    function extractPackets(buf) {
        const packets = [];
        for (;;) {
            const h = buf.indexOf(0x55);
            if (h === -1) { buf = []; break; }
            if (h > 0) buf = buf.slice(h);
            if (buf.length < 3) break;
            const pl = 0x03ff & (buf[1] | (buf[2] << 8));
            if (pl < 6 || pl > 120) { buf = buf.slice(1); continue; }
            if (buf.length < pl) break;
            if (pl === 38) packets.push(buf.slice(0, pl));
            buf = buf.slice(pl);
        }
        return { packets, rest: buf };
    }

    const sm = { lx: 0, ly: 0, rx: 0, ry: 0 };
    // -> { axes:[lx,ly,rx,ry] in [-1,1] (XInput convention, up=+1), buttons:{A,B} }
    function decode(p) {
        const a = 1 - cfg.smoothing;
        sm.rx = a * stick(u16(p, 13), cfg.expo.rx) + cfg.smoothing * sm.rx;
        sm.ry = a * stick(u16(p, 16), cfg.expo.ry) + cfg.smoothing * sm.ry;
        sm.ly = a * stick(u16(p, 19), cfg.expo.ly) + cfg.smoothing * sm.ly;
        sm.lx = a * stick(u16(p, 22), cfg.expo.lx) + cfg.smoothing * sm.lx;
        const cam = Math.max(-1, Math.min(1, (u16(p, 25) - 1024) / 660)) * 32767;
        let lx = sm.lx, ly = sm.ly, rx = sm.rx, ry = sm.ry;
        if (cfg.stickMode === 1) { ly = sm.ry; ry = sm.ly; }
        return { axes: [lx, ly, rx, ry], dial: cam / 32767, buttons: { A: cam <= -cfg.camThreshold, B: cam >= cfg.camThreshold } };
    }

    // ---- Web Serial connection (browser only) ----
    let port = null, running = false, lastRx = 0, wd = null;
    async function ping(writer) { try { await writer.write(PING); } catch (e) { /* port gone */ } }

    async function run(p, onFrame, onStatus) {
        await p.open({ baudRate: 921600 });
        port = p; running = true;
        const writer = p.writable.getWriter();
        const reader = p.readable.getReader();
        onStatus('connected');
        lastRx = performance.now();
        wd = setInterval(() => { if (performance.now() - lastRx > 25) { lastRx = performance.now(); ping(writer); } }, 25);
        ping(writer);
        let buf = [];
        try {
            while (running) {
                const { value, done } = await reader.read();
                if (done) break;
                if (!value) continue;
                for (let i = 0; i < value.length; i++) buf.push(value[i]);
                const r = extractPackets(buf);
                buf = r.rest;
                if (r.packets.length) {
                    lastRx = performance.now();
                    if (api.onPacket) for (const pk of r.packets) api.onPacket(pk);
                    onFrame(decode(r.packets[r.packets.length - 1]));
                    ping(writer);
                }
                if (buf.length > 512) buf = [];
            }
        } catch (e) {
            onStatus('error: ' + e.message);
        } finally {
            running = false; clearInterval(wd);
            try { reader.releaseLock(); writer.releaseLock(); await p.close(); } catch (e) {}
            onFrame({ axes: [0, 0, 0, 0], buttons: {} });
            onStatus('disconnected');
        }
    }

    async function connect(onFrame, onStatus, pick) {
        if (!('serial' in navigator)) { onStatus('Web Serial not supported - use Chrome or Edge'); return; }
        let p;
        if (pick) {
            try { p = await navigator.serial.requestPort(); } catch (e) { return; } // user cancelled
        } else {
            const ports = await navigator.serial.getPorts();
            if (!ports.length) return;
            p = ports[0];
        }
        run(p, onFrame, onStatus);
    }

    var api = { onPacket: null, connect, decode, extractPackets, stick, cfg, PING };
    if (typeof module !== 'undefined') module.exports = api; else root.RCSerial = api;
})(typeof window !== 'undefined' ? window : globalThis);
