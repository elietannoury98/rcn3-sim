// C / N / S flight-mode selector (Cine / Normal / Sport). Read by physics.js via window.flightMode.
(function () {
    const MODES = { C: 'Cine', N: 'Normal', S: 'Sport' };
    window.flightMode = localStorage.getItem('flightMode') || 'N';
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;right:14px;bottom:62px;z-index:99999;display:flex;gap:6px;font:700 14px system-ui';
    const btns = {};
    function set(m) {
        window.flightMode = m; localStorage.setItem('flightMode', m);
        for (const k in btns) {
            btns[k].style.background = k === m ? '#2f7bff' : '#1b2330';
            btns[k].style.color = k === m ? '#fff' : '#9fb0c8';
        }
    }
    for (const k in MODES) {
        const b = document.createElement('button');
        b.textContent = k; b.title = MODES[k];
        b.style.cssText = 'width:38px;height:38px;border:1px solid #33425a;border-radius:8px;cursor:pointer;box-shadow:0 2px 8px #0006';
        b.onclick = () => set(k);
        btns[k] = b; box.appendChild(b);
    }
    document.body.appendChild(box);
    set(window.flightMode);
    window.setFlightMode = set; // so a detected RC switch can drive it later
})();
