// Fake browser gamepad fed directly by the RC-N3 over Web Serial (no backend).
(function () {
    const real = navigator.getGamepads.bind(navigator);
    const idx = { A: 0, B: 1, X: 2, Y: 3 };
    let fake = null, last = 0;
    const mk = (axes, btns) => ({
        id: 'DJI RC-N3 (virtual)', index: 3, connected: true, mapping: 'standard', timestamp: performance.now(),
        axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!btns[i], touched: !!btns[i], value: btns[i] ? 1 : 0 }))
    });
    navigator.getGamepads = () => {
        const list = Array.from(real() || []);
        while (list.length < 4) list.push(null);
        if (fake && performance.now() - last < 1000) list[3] = fake;
        return list;
    };

    function onFrame(d) {
        const b = [];
        for (const k in d.buttons) if (d.buttons[k]) b[idx[k]] = true;
        // XInput up is +1, browser Gamepad API up is -1. Right stick X (roll) is flipped; left stick X (yaw) is as-is.
        const a = [d.axes[0], -d.axes[1], -d.axes[2], -d.axes[3], d.dial || 0];
        const first = !fake;
        fake = mk(a, b); last = performance.now();
        if (first) window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: fake }));
    }

    // Connect button
    const btn = document.createElement('button');
    btn.textContent = 'Connect RC-N3';
    btn.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:99999;padding:10px 16px;border:0;border-radius:8px;background:#2f7bff;color:#fff;font:600 14px system-ui;cursor:pointer;box-shadow:0 2px 10px #0006';
    const setStatus = s => { btn.textContent = s === 'connected' ? 'RC-N3 connected' : (s === 'disconnected' ? 'Connect RC-N3' : s); btn.style.background = s === 'connected' ? '#1a9d4b' : '#2f7bff'; };
    btn.onclick = () => RCSerial.connect(onFrame, setStatus, true);
    document.body.appendChild(btn);
    // Auto-reconnect if the browser already has permission for the port
    if (navigator.serial) {
        RCSerial.connect(onFrame, setStatus, false);
        navigator.serial.addEventListener('connect', () => RCSerial.connect(onFrame, setStatus, false));
    }
})();
