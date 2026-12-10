/* The chapter atlas opens each illustration at full size. Numbered callouts
   locate real components in the drawing and explain their work in that world. */
(() => {
  'use strict';
  const chapters = [
    {
      id: 'harbor',
      name: 'Switchtide Harbor',
      system: 'I/O bus',
      ink: '#405e68',
      glyph: 'M3 17h24M3 12h13l5-6h6M3 22h12l7 6h5M7 11v3m0 6v4',
      summary: 'Ride the copper bus between two eras.',
      components: [
        [
          'Processor package',
          0.548,
          0.372,
          'The gold contacts beneath the exposed silicon carry signals into the board. An address decoder selects which port receives the signal.',
        ],
        [
          'Heat sink',
          0.706,
          0.326,
          'The fins expose a wide metal surface to the cooling air. Follow their jagged outline to find the maglev crossing in Later.',
        ],
        [
          'Clock oscillator',
          0.818,
          0.273,
          'A quartz oscillator supplies a regular clock signal. Its tower marks the same spot in both eras.',
        ],
        ['USB-A receptacle', .176, .876, 'Four gold contacts sit on one side of the tongue. Two springs in the shell help hold a USB plug in place.', 'detail'],
      ],
    },
    {
      id: 'memory',
      name: 'Glass Memory Sea',
      system: 'DRAM',
      ink: '#416575',
      glyph: 'M5 5h20v22H5zM10 5v22m9-22v22M5 12h20M5 20h20M1 9h4m-4 7h4m-4 8h4m20-15h4m-4 7h4m-4 8h4',
      summary: 'Keep your return address alive in memory.',
      components: [
        [
          'Address array',
          0.33,
          0.56,
          'A wordline opens the access transistors in one row. Bitlines carry the small changes in voltage to sense amplifiers.',
        ],
        [
          'Storage capacitor',
          0.67,
          0.48,
          'A DRAM cell stores a bit as charge on a capacitor. These glass reservoirs make that hidden electrical state visible.',
        ],
        [
          'Refresh circuit',
          0.87,
          0.53,
          'Charge gradually leaks away. The memory controller periodically refreshes rows so their bits survive.',
        ],
        ['DDR4 key notch', .258, .877, 'The notch breaks the row of gold contacts off center. It lines up with a ridge in the socket so this module seats in one direction.', 'detail'],
      ],
    },
    {
      id: 'tensor',
      name: 'Tensor Loom',
      system: 'GPU',
      ink: '#55627c',
      glyph: 'M3 11 16 4l13 7-13 7zM3 16l13 7 13-7M3 21l13 7 13-7M9 8l13 7m-5-10 9 5',
      summary: 'Build an image across parallel lanes.',
      components: [
        [
          'Shared SRAM',
          0.15,
          0.51,
          'A nearby memory block stages values so several compute lanes can reuse them during a matrix multiply.',
        ],
        [
          'Matrix tile',
          0.51,
          0.47,
          'Each output takes products from a row and a column and adds them together. Many tiles can work side by side.',
        ],
        [
          'Output weave',
          0.75,
          0.8,
          'Completed output values leave the array along separate lanes. In the loom, those lanes become the strands of a span.',
        ],
        ['HBM stack', .679, .226, 'Four memory dies sit beside the GPU. Follow the copper columns through the layers. These through-silicon vias connect the stack vertically.', 'detail'],
      ],
    },
    {
      id: 'orchard',
      name: 'Clockwork Orchard',
      system: 'CPU',
      ink: '#50624c',
      glyph: 'M15 28V12M15 22 7 15v-5M15 17l8-7V6M15 14V5M4 5h6v5H4zm8-4h6v5h-6zm9 1h6v5h-6z',
      summary: 'Follow one instruction through a processor.',
      components: [
        [
          'Crystal oscillator',
          0.102,
          0.5,
          'A vibrating crystal provides a stable timing reference. The orchard turns that regular signal into a visible mechanical beat.',
        ],
        [
          'Register bank',
          0.772,
          0.835,
          'Registers hold the processor’s immediate working values. On an enabled clock edge a register captures a new value.',
        ],
        [
          'Dispatch cam',
          0.575,
          0.72,
          'A scheduler selects ready work for execution. The cam is the orchard’s mechanical illustration of one dispatch cycle.',
        ],
        ['4040 clock divider', .386, .823, 'The notch marks the pin-one end of this 16-lead chip. Its successive outputs divide the input clock by two, four, eight and beyond.', 'detail'],
      ],
    },
    {
      id:'board',name:'Copperline Junction',system:'Motherboard',ink:'#3b6156',
      glyph:'M3 5h26v23H3zM6 9h10v9H6zm15 0h5m-5 4h5M7 23h18',
      summary: 'Wake the board and connect its expansion slots.',
      components:[
        ['Firmware flash',.14,.58,'Nonvolatile flash keeps boot firmware available before the operating system starts. Firmware initializes devices and locates a boot target.'],
        ['CPU socket',.66,.39,'The socket aligns the processor contacts with the board. Its retention mechanism holds the package in place.'],
        ['Coin cell',.30,.26,'The backup battery keeps the real-time clock running when the main power is disconnected.'],
        ['Expansion slot',.61,.71,'A card seats in its keyed connector. PCI Express lanes carry data between the card and its root complex.'],
        ['Front USB header', .299, .579, 'Count the two rows. Pin 9 is missing so a matching keyed case plug fits the correct way around.', 'detail'],
      ],
    },
    {
      id:'storage',name:'Strata Vault',system:'Storage',ink:'#70575f',
      glyph:'M3 6h26v21H3zM7 11h18M7 17h18M7 23h6m8 0h4',
      summary: 'Copy a lost byte from disk to flash.',
      components:[
        ['NAND flash',.24,.46,'An SSD stores information as distinguishable charge states in flash cells. Its controller maps logical requests onto physical media.'],
        ['Disk actuator',.70,.55,'An actuator positions the head over a track. The rotating platter brings the requested sector under the head.'],
        ['M.2 connector',.19,.76,'M.2 describes a module and connector. An SSD must also use a protocol supported by its slot, such as PCIe with NVMe, or SATA.'],
        ['Floppy disk',.16,.88,'A removable diskette contains a flexible magnetic disk inside its jacket or case. The drive supplies the motor and head.'],
        ['SATA connectors', .727, .933, 'The narrow L-shaped connector has seven contacts for data. The wider one has fifteen for power.', 'detail'],
      ],
    },
    {
      id:'power',name:'Volt Foundry',system:'Power',ink:'#786043',
      glyph:'M3 7h8v19H3zM12 16h5l3-10 2 19 4-9h4',
      summary: 'Steady the power feeding the processor.',
      components:[
        ['Transformer',.41,.46,'In this switching supply a transformer transfers energy between windings. Downstream circuitry rectifies and filters the output.'],
        ['Filter capacitor',.14,.44,'An output capacitor stores charge. It helps smooth the supply voltage as the load changes.'],
        ['Output choke',.21,.66,'A wound inductor stores energy in its magnetic field and resists sudden changes in current.'],
        ['Voltage regulator',.77,.70,'The motherboard regulator converts a supply rail into the lower voltage demanded by a processor.'],
        ['Bridge rectifier', .059, .700, 'The two terminals marked ~ take alternating current. Four internal diodes keep the + and − output terminals the same polarity on both half-cycles.', 'detail'],
      ],
    },
    {
      id:'thermal',name:'Heatpipe Conservatory',system:'Cooling',ink:'#46675f',
      glyph:'M4 25h23M5 20h14q7 0 7-6V6M5 16h11q5 0 5-6V5M6 11V5m5 6V5m5 6V5',
      summary: 'Carry heat from the chip into the air.',
      components:[
        ['Contact plate',.27,.76,'A thin thermal interface fills tiny gaps between the chip lid and cooler, improving heat transfer into the metal.'],
        ['Heat pipe',.53,.45,'Working fluid evaporates at the hot end, condenses at the cool end and returns through a wick.'],
        ['Fin stack and fan',.77,.45,'Fins give the heat a large surface to leave from. Air moving through the fins carries that heat away.'],
        ['Four-wire fan plug', .888, .838, 'Two wires power the fan. A third reports its rotation speed, and a fourth takes the pulse-width control signal.', 'detail'],
      ],
    },
    {
      id:'network',name:'Packet Observatory',system:'Network',ink:'#4d627c',
      glyph:'M4 23a16 16 0 0124 0M8 19a11 11 0 0116 0M12 16a6 6 0 018 0M15 25h2v3h-2z',
      summary: 'Send a packet to the outside world.',
      components:[
        ['Ethernet socket',.16,.48,'Twisted pairs carry differential signals over the cable. The physical-layer transceiver converts between the line signal and digital data.'],
        ['Network controller',.61,.63,'A network interface sends and receives frames, moving data between the link and computer memory.'],
        ['Radio antenna',.83,.39,'An antenna couples radio-frequency current to an electromagnetic wave and receives signals travelling the other way.'],
        ['T568B plug', .258, .848, 'The solid blue and striped blue wires occupy pins 4 and 5. The green pair sits on either side of them, at pins 3 and 6.', 'detail'],
      ],
    },
    {
      id: 'prism',
      name: 'Prism Theatre',
      system: 'Display',
      ink: '#645671',
      glyph: 'M3 23 14 4l12 19H3zm8-5 3-5 3 5M19 12l8-4m-6 9 8-1m-6 6 6 2',
      summary: 'Bring picture and sound into sync.',
      components: [
        [
          'Framebuffer pair',
          0.192,
          0.665,
          'One buffer holds the image being shown while the next image is prepared in the other. Their roles can swap between frames.',
        ],
        [
          'Optical prism',
          0.568,
          0.443,
          'The glass steers light onto the theatre screen. The different wavelengths bend through different angles.',
        ],
        [
          'RGB display',
          0.841,
          0.423,
          'Each pixel combines red, green, and blue subpixels. The scan advances through rows to present a complete image.',
        ],
        ['VGA input', .375, .445, 'Three staggered rows of five sockets sit between two screw posts. This projector accepts analog video on its VGA input.', 'detail'],
      ],
    },
  ];
  const sources = new Map(
    Array.from(document.getElementById('atlasPlates').content.children, (el) => [
      el.dataset.world,
      el.dataset.plate,
    ]),
  );
  const plates = new Map();
  let current = null;
  let selected = Math.max(
    0,
    chapters.findIndex((c) => location.hash === '#atlas-' + c.id),
  );
  let part = 0;
  let revision = 0;
  const systemIcon = (chapter) =>
    '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="' + chapter.glyph + '"/></svg>';
  function layout() {
    return (
      '<div class="atlas-header"><h2 id="shellHeading" tabindex="-1">Hardware map</h2><button type="button" data-magnify aria-pressed="false">Zoom</button></div>' +
      '<nav class="atlas-index" aria-label="Choose a chapter">' +
      chapters
        .map(
          (c, i) =>
            '<button data-world-index="' +
            i +
            '" style="--system-ink:' +
            c.ink +
            '">' +
            systemIcon(c) +
            '<span>' +
            c.system +
            '</span></button>',
        )
        .join('') +
      '</nav>' +
      '<section aria-live="polite" class="chapter-study"><div class="atlas-image"><div class="atlas-optics"><div class="atlas-illustration"></div><div class="atlas-pins"></div></div></div>' +
      '<div class="atlas-information"><div class="atlas-intro"><small class="atlas-edition"></small><h3 class="atlas-name"></h3><p class="atlas-summary"></p>' +
      '<div class="atlas-doorways"><button class="action-btn atlas-play" data-ui="atlas-play"></button><button class="action-btn" data-ui="atlas-duo">Two players</button><button class="action-btn" data-ui="atlas-checkout">Try challenge</button><button class="action-btn atlas-archive" data-archive>History</button></div></div>' +
      '<div class="atlas-details"><div class="atlas-inspect" aria-label="Inspect a component"></div><h4 class="part-name"></h4><p class="part-description"></p></div></div></section>'
    );
  }
  async function readPlate(chapter) {
    if (!plates.has(chapter.id)) {
      // All sources come from our local asset manifest, including the embedded offline edition.
      const loading = fetch(sources.get(chapter.id))
        .then(async (response) => {
          if (!response.ok) throw Error('Illustration unavailable');
          const doc = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
          if (doc.documentElement.localName !== 'svg') throw Error('Invalid illustration');
          return doc.documentElement;
        })
        .catch((error) => {
          plates.delete(chapter.id);
          throw error;
        });
      plates.set(chapter.id, loading);
    }
    return plates.get(chapter.id);
  }
  function inspect(n) {
    const { root } = current,
      c = chapters[selected];
    part = n;
    const item = c.components[n];
    root.querySelector('.atlas-optics').style.transformOrigin =
      item[1] * 100 + '% ' + item[2] * 100 + '%';
    root.querySelector('.part-name').textContent = item[0];
    root.querySelector('.part-description').textContent = item[3];
    root
      .querySelectorAll('[data-part]')
      .forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.part) === n)));
  }
  function updateMotion() {
    if (!current) return;
    const svg = current.root.querySelector('.atlas-illustration > svg');
    if (!svg) return;
    if (current.reduced || document.hidden) {
      svg.pauseAnimations?.();
      if (current.reduced) svg.setCurrentTime?.(2);
    } else svg.unpauseAnimations?.();
  }
  async function select(i) {
    const { root, inGame } = current,
      version = ++revision,
      c = chapters[i];
    selected = i;
    root
      .querySelectorAll('[data-world-index]')
      .forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    const section = root.querySelector('.chapter-study');
    section.style.setProperty('--system-ink', c.ink);
    const pins = root.querySelector('.atlas-pins'),
      selectors = root.querySelector('.atlas-inspect');
    const image = root.querySelector('.atlas-illustration');
    image.replaceChildren();
    pins.replaceChildren();
    selectors.replaceChildren();
    const preview = root.querySelector('.atlas-image');
    preview.classList.remove('magnified');
    root.querySelector('[data-magnify]').setAttribute('aria-pressed', 'false');
    preview.style.aspectRatio = c.id === 'harbor' ? '16 / 9' : '1440 / 660';
    const stamp=root.querySelector('.atlas-edition');
    stamp.textContent='✓ Repaired';
    stamp.hidden=!current.cleared?.includes(c.id);
    root.querySelector('.atlas-name').textContent = c.name;
    root.querySelector('.atlas-summary').textContent = c.summary;
    const play = root.querySelector('.atlas-play');
    root.querySelector('[data-ui=atlas-duo]').hidden=inGame;
    play.textContent=inGame ? (c.id===current.activeId?'Resume':'Travel here') : 'Play solo';
    c.components.forEach(([name, x, y], j) => {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.dataset.part = j;
      pin.textContent = j + 1;
      pin.setAttribute('aria-label', 'Inspect ' + name);
      pin.title = name;
      const key = pin.cloneNode(true);
      key.className = 'atlas-key';
      selectors.appendChild(key);
      pin.style.left = x * 100 + '%';
      pin.style.top = y * 100 + '%';
      if (c.components[j][4] === 'detail') pin.classList.add('detail-pin');
      pins.appendChild(pin);
    });
    inspect(0);
    try {
      const plate = await readPlate(c);
      if (!current || revision !== version) return;
      const svg = document.importNode(plate, true);
      svg.setAttribute('aria-label', c.name + ' hardware landscape');
      svg.setAttribute('role', 'img');
      image.replaceChildren(svg);
      updateMotion();
    } catch {
      if (!current || revision !== version) return;
      const fallback = document.createElement('img');
      fallback.alt = c.name + ' hardware landscape';
      fallback.src = sources.get(c.id);
      image.replaceChildren(fallback);
    }
  }
  function click(e) {
    const world = e.target.closest('[data-world-index]'),
      component = e.target.closest('[data-part]');
    if (world) select(Number(world.dataset.worldIndex));
    if (e.target.closest('[data-archive]')) window.HardwareHistory.open(chapters[selected].id);
    if (component) inspect(Number(component.dataset.part));
    if (e.target.closest('[data-magnify]')) {
      const on = current.root.querySelector('.atlas-image').classList.toggle('magnified');
      current.root.querySelector('[data-magnify]').setAttribute('aria-pressed', String(on));
    }
  }
  function key(e) {
    const button = e.target.closest('[data-world-index], [data-part]');
    if (!button || !['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const world = button.hasAttribute('data-world-index'),
      n = world ? selected : part,
      length = world ? chapters.length : chapters[selected].components.length;
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? length - 1
          : (n + length + (e.key === 'ArrowRight' ? 1 : -1)) % length;
    const el = button.parentNode.children[next];
    el.click();
    el.focus({ preventScroll: true });
  }
  function mount(root, options) {
    current = { root, ...options };
    root.addEventListener('click', click);
    root.addEventListener('keydown', key);
    document.addEventListener('visibilitychange', updateMotion);
    select(options.initialId ? Math.max(0,chapters.findIndex(c=>c.id === options.initialId)) : selected);
  }
  function unmount() {
    if (!current) return;
    current.root.removeEventListener('click', click);
    current.root.removeEventListener('keydown', key);
    document.removeEventListener('visibilitychange', updateMotion);
    current.root.querySelector('.atlas-illustration > svg')?.pauseAnimations?.();
    current = null;
    revision++;
  }
  window.ChapterAtlas = { chapters, layout, mount, unmount, selected: () => chapters[selected].id };
})();
