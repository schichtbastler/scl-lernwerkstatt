export function renderSimulationPanel(container, varDefs, inputState, onInputChange) {
  container.innerHTML = '';
  const board = document.createElement('div');
  board.className = 'sim-board';

  for (const v of varDefs) {
    const labelText = v.isGlobal ? '"' + v.name + '"' : '#' + v.name;

    if (v.section === 'Input') {
      const card = document.createElement('div');
      card.className = 'sim-item';
      const label = document.createElement('strong');
      label.textContent = labelText;
      card.appendChild(label);

      if (v.address) {
        const addr = document.createElement('span');
        addr.className = 'badge';
        addr.textContent = v.address;
        card.appendChild(addr);
      }

      if (v.type === 'Bool') {
        const isNc = v.ui === 'button-nc';
        const isSwitch = v.ui === 'switch';
        const isSensor = v.ui === 'sensor';
        const btn = document.createElement('button');

        const updateBtn = () => {
          const val = Boolean(inputState[v.name]);
          if (isSwitch) {
            btn.textContent = val ? 'EIN' : 'AUS';
          } else if (isSensor) {
            btn.textContent = val ? 'Teil erkannt!' : 'Lichtschranke';
          } else if (isNc) {
            btn.textContent = val ? 'Öffner (zu)' : 'Gedrückt!';
          } else {
            btn.textContent = val ? 'Gedrückt' : 'Taster';
          }
          btn.className = val ? 'btn-ok' : '';
        };

        if (isSwitch) {
          btn.addEventListener('click', () => {
            inputState[v.name] = !inputState[v.name];
            updateBtn();
            onInputChange(v.name, inputState[v.name]);
          });
        } else {
          // Tastende Eingänge: gedrückt halten ODER mit "Halten" einrasten,
          // damit mehrere Taster gleichzeitig betätigt werden können (z. B. UND-Verknüpfung).
          let latched = false;
          let holdBtn = null;
          const setPressed = (pressed) => {
            const val = pressed ? !isNc : isNc;
            if (Boolean(inputState[v.name]) === val) { updateBtn(); return; }
            inputState[v.name] = val;
            updateBtn();
            onInputChange(v.name, val);
          };
          const press = (e) => {
            if (latched) return;
            if (e && e.pointerId !== undefined && btn.setPointerCapture) {
              try { btn.setPointerCapture(e.pointerId); } catch (_) { /* ignorieren */ }
            }
            setPressed(true);
          };
          const release = () => {
            if (latched) return;
            setPressed(false);
          };
          btn.style.touchAction = 'none';
          btn.addEventListener('pointerdown', press);
          btn.addEventListener('pointerup', release);
          btn.addEventListener('pointercancel', release);
          btn.addEventListener('lostpointercapture', release);
          btn.addEventListener('contextmenu', (e) => e.preventDefault());

          holdBtn = document.createElement('button');
          holdBtn.type = 'button';
          holdBtn.className = 'sim-hold';
          holdBtn.title = 'Einrasten: bleibt betätigt, bis du nochmal tippst – so kannst du mehrere Taster gleichzeitig drücken';
          const updateHold = () => {
            holdBtn.textContent = latched ? '🔒 Gehalten' : '🔓 Halten';
            holdBtn.setAttribute('aria-pressed', latched ? 'true' : 'false');
            holdBtn.classList.toggle('active', latched);
          };
          holdBtn.addEventListener('click', () => {
            latched = !latched;
            setPressed(latched);
            updateHold();
          });
          updateHold();
          card.__holdBtn = holdBtn;
        }
        updateBtn();
        card.appendChild(btn);
        if (card.__holdBtn) { card.appendChild(card.__holdBtn); delete card.__holdBtn; }
      } else if (v.ui === 'slider') {
        const wrap = document.createElement('div');
        wrap.className = 'slider-wrap';
        const valSpan = document.createElement('span');
        valSpan.className = 'badge';
        valSpan.textContent = String(inputState[v.name] ?? 0);

        const range = document.createElement('input');
        range.type = 'range';
        range.min = v.min ?? 0;
        range.max = v.max ?? 100;
        range.step = v.step ?? (v.type === 'Real' ? 0.5 : 1);
        range.value = inputState[v.name] ?? 0;
        range.addEventListener('input', () => {
          const val = v.type === 'Real' ? parseFloat(range.value) : parseInt(range.value, 10);
          inputState[v.name] = val;
          valSpan.textContent = String(val);
          onInputChange(v.name, val);
        });
        wrap.appendChild(range);
        wrap.appendChild(valSpan);
        card.appendChild(wrap);
      } else {
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.step = v.type === 'Real' ? '0.1' : '1';
        inp.value = inputState[v.name] ?? 0;
        inp.style.width = '96px';
        inp.style.fontSize = '1em';
        inp.addEventListener('input', () => {
          const val = v.type === 'Real' ? parseFloat(inp.value) || 0 : parseInt(inp.value, 10) || 0;
          inputState[v.name] = val;
          onInputChange(v.name, val);
        });
        card.appendChild(inp);
      }
      board.appendChild(card);
    }

    if (v.section === 'Output') {
      const card = document.createElement('div');
      card.className = v.ui === 'conveyor' ? 'sim-item conveyor-box' : 'sim-item';
      card.dataset.out = v.name;
      const label = document.createElement('strong');
      label.textContent = labelText;
      card.appendChild(label);

      if (v.address) {
        const addr = document.createElement('span');
        addr.className = 'badge';
        addr.textContent = v.address;
        card.appendChild(addr);
      }

      if (v.ui === 'conveyor') {
        card.insertAdjacentHTML(
          'beforeend',
          `<div class="conveyor-track">
             <div class="conveyor-part p1"></div>
             <div class="conveyor-part p2"></div>
           </div>
           <span class="badge conveyor-state">STOPP</span>`
        );
      } else if (v.ui === 'tank') {
        card.insertAdjacentHTML(
          'beforeend',
          `<div class="tank-shell">
             <div class="tank-fill" style="height:0%"></div>
             <div class="tank-label">0 %</div>
           </div>`
        );
      } else if (v.ui === 'counter') {
        const cnt = document.createElement('div');
        cnt.className = 'counter-display';
        cnt.textContent = '0';
        card.appendChild(cnt);
      } else if (v.ui === 'motor') {
        const m = document.createElement('div');
        m.className = 'motor-icon';
        m.textContent = 'M';
        card.appendChild(m);
      } else if (v.type === 'Bool') {
        const l = document.createElement('div');
        l.className = 'lamp';
        l.dataset.color = v.ui === 'lamp-red' ? 'red' : v.ui === 'lamp-amber' ? 'amber' : 'green';
        card.appendChild(l);
      } else {
        const disp = document.createElement('div');
        disp.className = 'badge';
        disp.style.fontSize = '1.2em';
        disp.textContent = '0';
        card.appendChild(disp);
      }
      board.appendChild(card);
    }
  }

  container.appendChild(board);
}

export function updateSimulationOutputs(container, snapshot) {
  container.querySelectorAll('[data-out]').forEach((card) => {
    const name = card.dataset.out;
    const val = snapshot[name];

    const conveyor = card.querySelector('.conveyor-track');
    const tankFill = card.querySelector('.tank-fill');
    const counter = card.querySelector('.counter-display');
    const lamp = card.querySelector('.lamp');
    const motor = card.querySelector('.motor-icon');
    const disp = card.querySelector('.badge:last-child');

    if (conveyor) {
      conveyor.className = val ? 'conveyor-track running' : 'conveyor-track';
      const st = card.querySelector('.conveyor-state');
      if (st) st.textContent = val ? 'LÄUFT' : 'STOPP';
    } else if (tankFill) {
      const pct = Math.max(0, Math.min(100, Number(val) || 0));
      tankFill.style.height = `${pct}%`;
      const lbl = card.querySelector('.tank-label');
      if (lbl) lbl.textContent = `${Math.round(pct)} %`;
    } else if (counter) {
      counter.textContent = String(val ?? 0);
    } else if (lamp) {
      lamp.className = val ? `lamp on-${lamp.dataset.color}` : 'lamp';
    } else if (motor) {
      motor.className = val ? 'motor-icon running' : 'motor-icon';
    } else if (disp) {
      disp.textContent = typeof val === 'number' ? String(Math.round(val * 100) / 100) : String(val);
    }
  });
}