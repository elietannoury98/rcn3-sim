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
    } else {
        // Browser can't talk to the remote (Firefox, Safari, or a non-https page): say so clearly
        const secure = window.isSecureContext;
        btn.disabled = true;
        btn.textContent = 'Remote not supported here';
        btn.style.background = '#55607a';
        btn.style.cursor = 'not-allowed';
        const bar = document.createElement('div');
        bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:100000;padding:10px 44px 10px 16px;background:#b45309;color:#fff;font:600 14px/1.4 system-ui;text-align:center;box-shadow:0 2px 12px #0008';
        bar.textContent = secure
            ? 'To fly with your DJI RC-N3, open this page in Google Chrome, Microsoft Edge or another Chromium browser on a computer. Firefox and Safari can\'t connect to the remote.'
            : 'This page must be opened over https (or localhost) to connect the RC-N3. Use Chrome, Edge or another Chromium browser.';
        const x = document.createElement('button');
        x.textContent = '✕';
        x.setAttribute('aria-label', 'Dismiss');
        x.style.cssText = 'position:absolute;right:10px;top:50%;transform:translateY(-50%);border:0;background:transparent;color:#fff;font-size:16px;cursor:pointer';
        x.onclick = () => bar.remove();
        bar.appendChild(x);
        document.body.appendChild(bar);
    }
})();
