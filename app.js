// app.js – JavaScript logic for Caja Mackinder Merinense
// This script is largely unchanged from the original implementation, but it now works with the external CSS.

const canvas = document.getElementById('mackinderCanvas');
const ctx = canvas.getContext('2d');

let mode = 'division';
let activeColor = '#2563eb';
let centralTokens = [];
let residueTokens = [];
let boxTokens = Array.from({ length: 10 }, () => []);

let dragData = null;
let isDragging = false;

let centralArea = { x: 40, y: 20, w: 640, h: 200, radius: 20 };
let residueArea = { x: 720, y: 20, w: 220, h: 200, radius: 20 };
let boxAreas = [];

let isMobileLayout = false;

function resizeCanvas() {
    if (window.innerWidth <= 768) {
        isMobileLayout = true;
        canvas.width = 600;
        canvas.height = 1100;
    } else {
        isMobileLayout = false;
        canvas.width = 1000;
        canvas.height = 620;
    }
    draw();
}

function updateAreas() {
    const showResidue = (mode === 'division');
    boxAreas = [];
    
    if (isMobileLayout) {
        const padX = 20;
        const width = 600 - (padX * 2);
        
        if (showResidue) {
            centralArea = { x: padX, y: 20, w: width, h: 180, radius: 15 };
            residueArea = { x: padX, y: 215, w: width, h: 100, radius: 15 };
        } else {
            centralArea = { x: padX, y: 20, w: width, h: 200, radius: 15 };
            residueArea = { x: 0, y: 0, w: 0, h: 0, radius: 0 };
        }
        
        const cols = 2;
        const boxWidth = (width - 20) / cols;
        const boxHeight = 130;
        const startX = padX;
        const startY = showResidue ? 335 : 240;
        
        for (let i = 0; i < 10; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = startX + col * (boxWidth + 20);
            const y = startY + row * (boxHeight + 20);
            boxAreas.push({ x, y, w: boxWidth, h: boxHeight, radius: 12, id: i });
        }
    } else {
        if (showResidue) {
            centralArea = { x: 40, y: 20, w: 640, h: 200, radius: 20 };
            residueArea = { x: 720, y: 20, w: 220, h: 200, radius: 20 };
        } else {
            centralArea = { x: 40, y: 20, w: 700, h: 200, radius: 20 };
            residueArea = { x: 0, y: 0, w: 0, h: 0, radius: 0 };
        }
        const cols = 5;
        const totalWidth = showResidue ? 920 : 960;
        const boxWidth = (totalWidth - 40 - (cols - 1) * 20) / cols;
        const boxHeight = 150;
        const startX = 40;
        const y1 = 260;
        const y2 = 420;
        for (let i = 0; i < 10; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = startX + col * (boxWidth + 20);
            const y = row === 0 ? y1 : y2;
            boxAreas.push({ x, y, w: boxWidth, h: boxHeight, radius: 15, id: i });
        }
    }
}

let validationMessage = '';
let validationType = '';

function drawRoundedRect(x, y, w, h, r, fillColor, strokeColor, lineWidth, highlight = false) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.lineWidth = highlight ? 6 : (lineWidth || 3);
    ctx.strokeStyle = highlight ? '#ef4444' : (strokeColor || '#94a3b8');
    ctx.stroke();
}

function drawToken(token, x, y, radius = 13) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.shadowColor = 'rgba(0,0,0,0.1)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = token.color;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'white';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = token.color === '#dc2626' ? 'D' : 'U';
    ctx.fillText(label, x, y);
    ctx.textAlign = 'start';
    ctx.textBaseline = 'alphabetic';
}

function drawTokensInArea(area, tokens, startYOffset = 50) {
    if (area.w === 0) return;
    const startX = area.x + 15;
    const startY = area.y + startYOffset;
    const spacing = 30;
    const maxPerRow = Math.floor((area.w - 30) / spacing);
    let row = 0, col = 0;
    tokens.forEach(token => {
        const x = startX + col * spacing;
        const y = startY + row * spacing;
        token._x = x;
        token._y = y;
        drawToken(token, x, y);
        col++;
        if (col >= maxPerRow) { col = 0; row++; }
    });
}

function draw() {
    updateAreas();
    const showResidue = (mode === 'division');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Central area
    drawRoundedRect(centralArea.x, centralArea.y, centralArea.w, centralArea.h, centralArea.radius, '#fffbeb', '#d97706', 4);
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(mode === 'division' ? '📦 Caja Central (Dividendo)' : '📦 Caja Central (Producto)', centralArea.x + 20, centralArea.y + 30);

    let centralValue = 0;
    let displayTokens = [];
    if (mode === 'division') {
        centralValue = centralTokens.reduce((s, t) => s + (t.color === '#dc2626' ? 10 : 1), 0);
        displayTokens = centralTokens;
    } else {
        centralValue = boxTokens.reduce((sum, arr) => sum + arr.reduce((s, t) => s + (t.color === '#dc2626' ? 10 : 1), 0), 0);
        const tens = Math.floor(centralValue / 10);
        const units = centralValue % 10;
        displayTokens = [];
        for (let i = 0; i < tens; i++) displayTokens.push({ color: '#dc2626' });
        for (let i = 0; i < units; i++) displayTokens.push({ color: '#2563eb' });
    }
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1e293b';
    ctx.fillText('Valor: ' + centralValue, centralArea.x + centralArea.w / 2, centralArea.y + centralArea.h - 16);
    ctx.textAlign = 'start';

    drawTokensInArea(centralArea, displayTokens, 70);

    // Residue (only division)
    if (showResidue) {
        drawRoundedRect(residueArea.x, residueArea.y, residueArea.w, residueArea.h, residueArea.radius, '#fef2f2', '#dc2626', 4);
        ctx.fillStyle = '#991b1b';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText('🔄 Residuos', residueArea.x + 20, residueArea.y + 28);
        drawTokensInArea(residueArea, residueTokens, 55);
    }

    // Small boxes
    boxAreas.forEach((area, i) => {
        const highlight = (validationType === 'error' && validationMessage.includes(`Caja ${i+1}`));
        drawRoundedRect(area.x, area.y, area.w, area.h, area.radius, '#ffffff', '#2563eb', 3, highlight);
        ctx.fillStyle = '#1e3a8a';
        ctx.font = 'bold 14px sans-serif';
        const count = boxTokens[i].length;
        ctx.fillText(`Caja ${i+1} (${count})`, area.x + 12, area.y + 22);
        drawTokensInArea(area, boxTokens[i], 48);
    });

    const msgBox = document.getElementById('messageBox');
    if (validationMessage) {
        msgBox.textContent = validationMessage;
        msgBox.className = 'message-box ' + validationType;
    } else {
        if (mode === 'division') {
            msgBox.textContent = '💡 Arrastra fichas · Doble clic en caja ➜ central · Clic derecho en roja ➜ 10 unidades';
        } else {
            msgBox.textContent = '💡 Clic en caja ➜ agregar ficha · Clic derecho en ficha ➜ eliminar · Valida cuando los grupos sean iguales';
        }
        msgBox.className = 'message-box';
    }

    const boxesUsed = boxTokens.filter(arr => arr.length > 0).length;
    const allTokens = [...centralTokens, ...residueTokens, ...boxTokens.flat()];
    const totalAll = allTokens.reduce((s, t) => s + (t.color === '#dc2626' ? 10 : 1), 0);
    const nonEmptyBox = boxTokens.find(arr => arr.length > 0);
    const valuePerBox = nonEmptyBox ? nonEmptyBox.reduce((s, t) => s + (t.color === '#dc2626' ? 10 : 1), 0) : '-';

    let centralCount = mode === 'division' ? centralTokens.length : boxTokens.reduce((sum, arr) => sum + arr.length, 0);
    document.getElementById('centralCount').textContent = centralCount;
    document.getElementById('valuePerBox').textContent = valuePerBox;
    document.getElementById('boxesUsed').textContent = boxesUsed;
    document.getElementById('residueCount').textContent = residueTokens.length;
    document.getElementById('totalValue').textContent = totalAll;
    document.getElementById('residueBadge').style.display = showResidue ? 'inline-flex' : 'none';
}

function getTokenAt(x, y, tokens) {
    for (let i = tokens.length - 1; i >= 0; i--) {
        const t = tokens[i];
        if (!t._x) continue;
        const dx = x - t._x;
        const dy = y - t._y;
        if (dx * dx + dy * dy < 18 * 18) return { token: t, index: i };
    }
    return null;
}

function getBoxIndexAt(x, y) {
    for (let i = 0; i < boxAreas.length; i++) {
        const a = boxAreas[i];
        if (x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) return i;
    }
    return -1;
}

function isInArea(x, y, area) {
    return x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h;
}

function handleContextMenu(e) {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    if (mode === 'division') {
        for (let i = 0; i < boxTokens.length; i++) {
            const res = getTokenAt(x, y, boxTokens[i]);
            if (res && res.token.color === '#dc2626') {
                boxTokens[i].splice(res.index, 1);
                for (let j = 0; j < 10; j++) centralTokens.push({ color: '#2563eb' });
                validationMessage = '🔁 Decena descompuesta en 10 unidades (añadidas a la central).';
                validationType = 'info';
                draw();
                return;
            }
        }
        const resC = getTokenAt(x, y, centralTokens);
        if (resC && resC.token.color === '#dc2626') {
            centralTokens.splice(resC.index, 1);
            for (let j = 0; j < 10; j++) centralTokens.push({ color: '#2563eb' });
            validationMessage = '🔁 Decena descompuesta en 10 unidades en la central.';
            validationType = 'info';
            draw();
            return;
        }
        const anyToken = getTokenAt(x, y, [...centralTokens, ...residueTokens, ...boxTokens.flat()]);
        if (anyToken && anyToken.token.color === '#2563eb') {
            validationMessage = 'ℹ️ Solo se pueden descomponer fichas rojas (decenas).';
            validationType = 'warning';
            draw();
        }
    } else {
        for (let i = 0; i < boxTokens.length; i++) {
            const res = getTokenAt(x, y, boxTokens[i]);
            if (res) {
                boxTokens[i].splice(res.index, 1);
                validationMessage = '🗑️ Ficha eliminada.';
                validationType = 'info';
                draw();
                return;
            }
        }
    }
}

function handlePointerDown(e) {
    if (e.button === 2) return; // Ignore right-clicks here, handled by contextmenu
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const showResidue = (mode === 'division');
    let found = false;
    if (mode === 'division') {
        for (let i = 0; i < boxTokens.length; i++) {
            const res = getTokenAt(x, y, boxTokens[i]);
            if (res) {
                dragData = { type: 'box', boxIndex: i, tokenIndex: res.index, offsetX: x - res.token._x, offsetY: y - res.token._y };
                found = true;
                break;
            }
        }
        if (!found) {
            const resCentral = getTokenAt(x, y, centralTokens);
            if (resCentral) {
                dragData = { type: 'central', tokenIndex: resCentral.index, offsetX: x - resCentral.token._x, offsetY: y - resCentral.token._y };
                found = true;
            }
        }
        if (!found && showResidue) {
            const resResidue = getTokenAt(x, y, residueTokens);
            if (resResidue) {
                dragData = { type: 'residue', tokenIndex: resResidue.index, offsetX: x - resResidue.token._x, offsetY: y - resResidue.token._y };
                found = true;
            }
        }
    }

    if (found && mode === 'division') {
        isDragging = true;
        canvas.style.cursor = 'grabbing';
        validationMessage = '';
        validationType = '';
        draw();
    } else {
        // Click actions (add token, move token to box, etc.)
        if (mode === 'division') {
            if (isInArea(x, y, centralArea)) {
                centralTokens.push({ color: activeColor });
                validationMessage = '';
                validationType = '';
                draw();
                return;
            } else if (showResidue && isInArea(x, y, residueArea)) {
                if (centralTokens.length > 0) {
                    const token = centralTokens.pop();
                    if (token) residueTokens.push(token);
                    validationMessage = '';
                    validationType = '';
                    draw();
                    return;
                }
            }
        }

        const boxIdx = getBoxIndexAt(x, y);
        if (boxIdx !== -1) {
            if (mode === 'division') {
                let idxToMove = -1;
                for (let i = centralTokens.length - 1; i >= 0; i--) {
                    if (centralTokens[i].color === activeColor) { idxToMove = i; break; }
                }
                if (idxToMove !== -1) {
                    const token = centralTokens.splice(idxToMove, 1)[0];
                    boxTokens[boxIdx].push(token);
                    validationMessage = '';
                    validationType = '';
                    draw();
                } else {
                    validationMessage = `⚠️ No hay fichas ${activeColor === '#2563eb' ? 'UNIDADES' : 'DECENAS'} en la caja central.`;
                    validationType = 'error';
                    draw();
                }
            } else if (mode === 'multiplication') {
                boxTokens[boxIdx].push({ color: activeColor });
                validationMessage = '';
                validationType = '';
                draw();
            }
        }
    }
}

function handlePointerMove(e) {
    if (!isDragging || !dragData) return;
    e.preventDefault();
    canvas.style.cursor = 'grabbing';
}

function handlePointerUp(e) {
    if (!isDragging || !dragData) return;
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const showResidue = (mode === 'division');
    let token = null;
    if (dragData.type === 'box') {
        const arr = boxTokens[dragData.boxIndex];
        if (dragData.tokenIndex < arr.length) token = arr.splice(dragData.tokenIndex, 1)[0];
    } else if (dragData.type === 'central') {
        if (dragData.tokenIndex < centralTokens.length) token = centralTokens.splice(dragData.tokenIndex, 1)[0];
    } else if (dragData.type === 'residue' && showResidue) {
        if (dragData.tokenIndex < residueTokens.length) token = residueTokens.splice(dragData.tokenIndex, 1)[0];
    }

    if (token) {
        let dropped = false;
        if (isInArea(x, y, centralArea)) { centralTokens.push(token); dropped = true; }
        else if (showResidue && isInArea(x, y, residueArea)) { residueTokens.push(token); dropped = true; }
        else {
            const boxIdx = getBoxIndexAt(x, y);
            if (boxIdx !== -1) { boxTokens[boxIdx].push(token); dropped = true; }
        }
        if (!dropped) {
            if (dragData.type === 'box') centralTokens.push(token);
            else if (dragData.type === 'central') centralTokens.splice(dragData.tokenIndex, 0, token);
            else if (dragData.type === 'residue' && showResidue) residueTokens.splice(dragData.tokenIndex, 0, token);
        }
        validationMessage = '';
        validationType = '';
    }
    isDragging = false;
    dragData = null;
    canvas.style.cursor = 'grab';
    draw();
}

function handleDoubleClick(e) {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    if (mode === 'division') {
        for (let i = 0; i < boxTokens.length; i++) {
            const res = getTokenAt(x, y, boxTokens[i]);
            if (res) {
                const token = boxTokens[i].splice(res.index, 1)[0];
                if (token) centralTokens.push(token);
                validationMessage = '';
                validationType = '';
                draw();
                return;
            }
        }
        const resC = getTokenAt(x, y, centralTokens);
        if (resC) {
            validationMessage = '🔒 Las fichas de la caja central no se pueden eliminar.';
            validationType = 'warning';
            draw();
            return;
        }
        const resR = getTokenAt(x, y, residueTokens);
        if (resR) {
            residueTokens.splice(resR.index, 1);
            validationMessage = '';
            validationType = '';
            draw();
            return;
        }
    } else {
        for (let i = 0; i < boxTokens.length; i++) {
            const res = getTokenAt(x, y, boxTokens[i]);
            if (res) {
                boxTokens[i].splice(res.index, 1);
                validationMessage = '';
                validationType = '';
                draw();
                return;
            }
        }
    }
}

canvas.addEventListener('contextmenu', handleContextMenu);
canvas.addEventListener('mousedown', handlePointerDown);
canvas.addEventListener('mousemove', handlePointerMove);
canvas.addEventListener('mouseup', handlePointerUp);
canvas.addEventListener('dblclick', handleDoubleClick);

canvas.addEventListener('touchstart', (e) => {
    if (isScrollMode) return;
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousedown', { clientX: touch.clientX, clientY: touch.clientY });
    canvas.dispatchEvent(mouseEvent);
    e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
    if (isScrollMode) return;
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousemove', { clientX: touch.clientX, clientY: touch.clientY });
    canvas.dispatchEvent(mouseEvent);
    e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchend', (e) => {
    if (isScrollMode) return;
    const mouseEvent = new MouseEvent('mouseup', {});
    canvas.dispatchEvent(mouseEvent);
    e.preventDefault();
}, { passive: false });

let isScrollMode = false;
function toggleScrollMode() {
    isScrollMode = !isScrollMode;
    const btn = document.getElementById('btnScrollToggle');
    const icon = document.getElementById('scrollIcon');
    const text = document.getElementById('scrollText');
    
    if (isScrollMode) {
        btn.classList.add('active-scroll');
        icon.textContent = '↕️';
        text.textContent = 'Desplazar';
        canvas.style.touchAction = 'auto';
    } else {
        btn.classList.remove('active-scroll');
        icon.textContent = '🖐️';
        text.textContent = 'Fichas';
        canvas.style.touchAction = 'none';
    }
}

let pendingMode = null;

function switchTab(m) {
    // Don't do anything if clicking the already-active tab
    if (m === mode) return;

    pendingMode = m;
    const from = mode === 'division' ? 'DIVISIÓN' : 'MULTIPLICACIÓN';
    const to = m === 'division' ? 'DIVISIÓN' : 'MULTIPLICACIÓN';
    document.getElementById('switchMessage').textContent =
        `Estás cambiando de ${from} a ${to}. Se vaciarán todos los datos actuales para empezar de nuevo.`;
    document.getElementById('switchModal').classList.add('active');
}

function confirmSwitch() {
    document.getElementById('switchModal').classList.remove('active');
    if (!pendingMode) return;
    setMode(pendingMode);
    pendingMode = null;
}

function cancelSwitch() {
    document.getElementById('switchModal').classList.remove('active');
    pendingMode = null;
}

function setMode(m) {
    mode = m;

    // Full reset — leave everything empty and ready to start
    centralTokens = [];
    residueTokens = [];
    boxTokens = Array.from({ length: 10 }, () => []);

    // Update tab UI
    document.getElementById('tabDivision').classList.toggle('active', m === 'division');
    document.getElementById('tabMultiplication').classList.toggle('active', m === 'multiplication');

    // Show/hide division-only controls
    const btnDescomponer = document.getElementById('btnDescomponer');
    const btnComponer = document.getElementById('btnComponer');
    if (m === 'division') {
        btnDescomponer.style.display = 'inline-block';
        btnComponer.style.display = 'inline-block';
    } else {
        btnDescomponer.style.display = 'none';
        btnComponer.style.display = 'none';
    }

    validationMessage = '';
    validationType = '';
    draw();
}

function setColor(type) {
    activeColor = type === 'units' ? '#2563eb' : '#dc2626';
    document.getElementById('btnUnits').classList.toggle('active', type === 'units');
    document.getElementById('btnTens').classList.toggle('active', type === 'tens');
    validationMessage = '';
    validationType = '';
    draw();
}

function descomponer() {
    if (mode === 'multiplication') {
        const msg = '⚠️ En modo multiplicación no se puede descomponer.';
        validationMessage = msg;
        validationType = 'error';
        draw();
        showErrorModal(msg);
        return;
    }
    let idx = -1;
    for (let i = 0; i < centralTokens.length; i++) {
        if (centralTokens[i].color === '#dc2626') { idx = i; break; }
    }
    if (idx === -1) {
        const msg = '⚠️ No hay decenas (fichas rojas) en la caja central para descomponer.';
        validationMessage = msg;
        validationType = 'error';
        draw();
        showErrorModal(msg);
        return;
    }
    centralTokens.splice(idx, 1);
    for (let j = 0; j < 10; j++) centralTokens.push({ color: '#2563eb' });
    validationMessage = '🔽 Decena descompuesta en 10 unidades.';
    validationType = 'info';
    draw();
}

function componer() {
    if (mode === 'multiplication') {
        const msg = '⚠️ En modo multiplicación no se puede componer.';
        validationMessage = msg;
        validationType = 'error';
        draw();
        showErrorModal(msg);
        return;
    }
    const units = centralTokens.filter(t => t.color === '#2563eb');
    const numUnits = units.length;
    if (numUnits < 10) {
        const msg = `⚠️ Se necesitan al menos 10 unidades para componer una decena. Tienes ${numUnits}.`;
        validationMessage = msg;
        validationType = 'error';
        draw();
        showErrorModal(msg);
        return;
    }
    const newTens = Math.floor(numUnits / 10);
    const remainingUnits = numUnits % 10;
    const newTokens = centralTokens.filter(t => t.color !== '#2563eb');
    for (let i = 0; i < newTens; i++) newTokens.push({ color: '#dc2626' });
    for (let i = 0; i < remainingUnits; i++) newTokens.push({ color: '#2563eb' });
    centralTokens = newTokens;
    validationMessage = `🔼 ${newTens} decena(s) formada(s) a partir de ${numUnits} unidades. Sobran ${remainingUnits} unidades.`;
    validationType = 'info';
    draw();
}

function showSuccessModal(message) {
    document.getElementById('successMessage').textContent = message;
    if (mode === 'multiplication') {
        document.getElementById('successTitle').textContent = '¡Multiplicación correcta!';
    } else {
        document.getElementById('successTitle').textContent = '¡Felicidades!';
    }
    document.getElementById('successModal').classList.add('active');
}

function showErrorModal(message) {
    document.getElementById('errorMessage').textContent = message;
    document.getElementById('errorModal').classList.add('active');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}

function validateDistribution() {
    if (mode === 'division') {
        const centralValue = centralTokens.reduce((s, t) => s + (t.color === '#dc2626' ? 10 : 1), 0);
        if (centralValue !== 0) {
            const msg = `⚠️ Aún quedan fichas en la caja central (valor ${centralValue}). Repártelas todas antes de validar.`;
            validationMessage = msg;
            validationType = 'error';
            draw();
            showErrorModal(msg);
            return;
        }
        const boxValues = boxTokens.map((arr, idx) => ({ index: idx, value: arr.reduce((s, t) => s + (t.color === '#dc2626' ? 10 : 1), 0) })).filter(b => b.value > 0);
        if (boxValues.length < 2) {
            const msg = '⚠️ Se necesitan al menos 2 cajas con fichas para comparar.';
            validationMessage = msg;
            validationType = 'error';
            draw();
            showErrorModal(msg);
            return;
        }
        const firstValue = boxValues[0].value;
        const allEqual = boxValues.every(b => b.value === firstValue);
        if (!allEqual) {
            const diffs = boxValues.filter(b => b.value !== firstValue).map(b => `Caja ${b.index+1} (valor ${b.value})`);
            const msg = `❌ Reparto desigual. Las siguientes cajas no coinciden con el valor esperado ${firstValue}: ${diffs.join(', ')}.`;
            validationMessage = msg;
            validationType = 'error';
            draw();
            showErrorModal(msg);
            return;
        }
        const residueValue = residueTokens.reduce((s, t) => s + (t.color === '#dc2626' ? 10 : 1), 0);
        const numBoxes = boxValues.length;
        const totalOriginal = numBoxes * firstValue + residueValue;
        let msg = `¡Reparto perfecto! Total original: ${totalOriginal} (${numBoxes} cajas con valor ${firstValue} cada una).`;
        if (residueValue === 0) msg += ' Residuo: 0 (división exacta).';
        else msg += ` Residuo: ${residueValue} (división inexacta).`;
        validationMessage = msg;
        validationType = 'success';
        draw();
        showSuccessModal(msg);
        return;
    }
    // Multiplication mode
    const boxValues = boxTokens.map((arr, idx) => ({ index: idx, value: arr.reduce((s, t) => s + (t.color === '#dc2626' ? 10 : 1), 0) })).filter(b => b.value > 0);
    if (boxValues.length < 2) {
        const msg = '⚠️ Se necesitan al menos 2 cajas con fichas para multiplicar.';
        validationMessage = msg;
        validationType = 'error';
        draw();
        showErrorModal(msg);
        return;
    }
    const firstValue = boxValues[0].value;
    const allEqual = boxValues.every(b => b.value === firstValue);
    if (!allEqual) {
        const diffs = boxValues.filter(b => b.value !== firstValue).map(b => `Caja ${b.index+1} (valor ${b.value})`);
        const msg = `❌ Los grupos no son iguales. Las siguientes cajas no coinciden con el valor esperado ${firstValue}: ${diffs.join(', ')}.`;
        validationMessage = msg;
        validationType = 'error';
        draw();
        showErrorModal(msg);
        return;
    }
    const numBoxes = boxValues.length;
    const product = numBoxes * firstValue;
    const msg = `¡Multiplicación correcta! ${numBoxes} cajas con valor ${firstValue} cada una = ${product}.`;
    validationMessage = msg;
    validationType = 'success';
    draw();
    showSuccessModal(msg);
}

function clearBoxes() {
    for (let i = 0; i < boxTokens.length; i++) {
        while (boxTokens[i].length > 0) {
            const token = boxTokens[i].pop();
            if (token && mode === 'division') centralTokens.push(token);
        }
    }
    validationMessage = '🧹 Cajas vaciadas.';
    validationType = 'info';
    draw();
}

function resetApp() {
    centralTokens = [];
    residueTokens = [];
    boxTokens = Array.from({ length: 10 }, () => []);
    validationMessage = '';
    validationType = '';
    draw();
}

// Initialize
setMode('multiplication');
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
