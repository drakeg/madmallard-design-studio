<script lang="ts">
  import { parseProject, type Shape } from "./project";
  import { defaultBrand, loadBrand, saveBrand, serializeBrand, parseBrandProfile } from "./branding";
  let brand = $state(loadBrand());
  let draftName = $state(brand.name);
  let draftAccent = $state(brand.accent);
  let brandingOpen = $state(false);
  let brandStatus = $state('');
  $effect(() => { document.title = brand.name; });
  function applyBrand(reset = false) {
    try {
      brand = saveBrand(reset ? defaultBrand : {name:draftName, accent:draftAccent});
      draftName = brand.name; draftAccent = brand.accent;
      brandStatus = 'Brand saved on this device.';
    } catch (error) { brandStatus = error instanceof Error ? error.message : 'Unable to save brand.'; }
  }
  function exportBrand() {
    const url = URL.createObjectURL(new Blob([serializeBrand(brand)], {type:'application/json'}));
    const link = document.createElement('a');
    link.href = url; link.download = 'brand.mmds.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    brandStatus = 'Saved brand profile download requested.';
  }
  async function importBrand(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0]; input.value = '';
    if (!file) return;
    try {
      if (file.size > 16384) throw new Error('Brand profile exceeds 16 KB.');
      const imported = parseBrandProfile(await file.text());
      draftName = imported.name; draftAccent = imported.accent;
      brandStatus = 'Profile loaded. Select Apply brand to save it.';
    } catch (error) { brandStatus = error instanceof Error ? error.message : 'Unable to import profile.'; }
  }
  let tool = $state<'Select' | 'Rectangle' | 'Ellipse'>('Select');
  let zoom = $state(100);
  let panX = $state(0);
  let panY = $state(0);
  let spaceHeld = $state(false);
  let panning = $state<{pointerId:number; startX:number; startY:number; x:number; y:number} | null>(null);
  function panStart(event: PointerEvent) {
    if (event.button !== 1 && !(spaceHeld && event.button === 0)) return;
    event.preventDefault();
    panning = {pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,x:panX,y:panY};
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }
  function panMove(event: PointerEvent) {
    if (!panning || panning.pointerId !== event.pointerId) return;
    panX = panning.x + event.clientX - panning.startX;
    panY = panning.y + event.clientY - panning.startY;
  }
  function panEnd(event: PointerEvent) { if (panning?.pointerId === event.pointerId) panning = null; }
  function resetView() { zoom = 100; panX = 0; panY = 0; }
  function onKeyup(event: KeyboardEvent) { if (event.code === 'Space') spaceHeld = false; }

  let shapes = $state<Shape[]>([{ id: 1, kind: 'Rectangle', x: 100, y: 90, width: 140, height: 100, color: '#5378dc' }]);
  let selectedId = $state<number | null>(1);
  let nextId = 2;
  let fileStatus = $state('');
  let fileInput: HTMLInputElement;
  function saveProject() {
    const data = JSON.stringify({version: 1, shapes: $state.snapshot(shapes)}, null, 2);
    const url = URL.createObjectURL(new Blob([data], {type: 'application/json'}));
    const link = document.createElement('a');
    link.href = url; link.download = 'design.mmds.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    fileStatus = 'Project download requested.';
  }
  async function openProject(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0]; input.value = '';
    if (!file) return;
    try {
      if (file.size > 5_000_000) throw new Error('Project exceeds 5 MB.');
      const imported = parseProject(await file.text());
      if (!confirm('Replace the current canvas with this project? Save your current work first if needed.')) return;
      shapes = imported; selectedId = null;
      nextId = imported.reduce((max, shape) => Math.max(max, shape.id), 0) + 1;
      undoStack = []; redoStack = []; drag = null; tool = 'Select'; resetView();
      fileStatus = 'Project opened.';
    } catch (error) { fileStatus = error instanceof Error ? error.message : 'Unable to open project.'; }
  }
  const tools = ['Select', 'Rectangle', 'Ellipse'] as const;
  const selected = $derived(shapes.find(s => s.id === selectedId));
  type Snapshot = { shapes: Shape[]; selectedId: number | null };
  let undoStack = $state<Snapshot[]>([]);
  let redoStack = $state<Snapshot[]>([]);
  const snapshot = (): Snapshot => ({ shapes: $state.snapshot(shapes).map(s => ({...s})), selectedId });
  function checkpoint() { undoStack.push(snapshot()); if (undoStack.length > 100) undoStack.shift(); redoStack = []; }
  function undo() { if (!undoStack.length) return; redoStack.push(snapshot()); restore(undoStack.pop()!); }
  function redo() { if (!redoStack.length) return; undoStack.push(snapshot()); restore(redoStack.pop()!); }
  function restore(state: Snapshot) { shapes = state.shapes.map(s => ({...s})); selectedId = state.selectedId; drag = null; }
  function updateSelected(field: 'x' | 'y' | 'width' | 'height', value: number) {
    if (!selected || !Number.isFinite(value)) return;
    checkpoint(); selected[field] = field === 'width' || field === 'height' ? Math.max(1, value) : value;
  }
  function updateColor(value: string) { if (!selected) return; checkpoint(); selected.color = value; }


  function addShape(kind: 'Rectangle' | 'Ellipse') {
    checkpoint();
    const id = nextId++;
    shapes.push({ id, kind, x: 70 + (id * 24) % 280, y: 60 + (id * 18) % 170, width: 130, height: 90, color: kind === 'Ellipse' ? '#e07c57' : '#5378dc' });
    selectedId = id;
    tool = 'Select';
  }
  let drag = $state<{ id: number; startX: number; startY: number; originX: number; originY: number } | null>(null);
  function startDrag(event: PointerEvent, shape: Shape) {
    if (tool !== 'Select' || event.button !== 0 || spaceHeld) return;
    selectedId = shape.id;
    checkpoint();
    drag = { id: shape.id, startX: event.clientX, startY: event.clientY, originX: shape.x, originY: shape.y };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    event.stopPropagation();
  }
  function moveDrag(event: PointerEvent) {
    if (!drag) return;
    const shape = shapes.find(item => item.id === drag?.id);
    if (!shape) return;
    shape.x = Math.round(drag.originX + (event.clientX - drag.startX) / (zoom / 100));
    shape.y = Math.round(drag.originY + (event.clientY - drag.startY) / (zoom / 100));
  }
  function endDrag() { drag = null; }
  function onCanvasClick(event: MouseEvent) {
    if (event.target !== event.currentTarget) return;
    if (tool !== 'Select') addShape(tool);
    else selectedId = null;
  }
  function onKeydown(event: KeyboardEvent) {
    if (event.code === 'Space' && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement) && !(event.target instanceof HTMLButtonElement)) {
      spaceHeld = true; event.preventDefault(); return;
    }
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault(); if (event.shiftKey) redo(); else undo(); return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); redo(); return; }
    if (!selected) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Delete', 'Backspace'].includes(event.key)) return;
    checkpoint();
    const delta = event.shiftKey ? 10 : 1;
    if (event.key === 'ArrowLeft') selected.x -= delta;
    else if (event.key === 'ArrowRight') selected.x += delta;
    else if (event.key === 'ArrowUp') selected.y -= delta;
    else if (event.key === 'ArrowDown') selected.y += delta;
    else if (event.key === 'Delete' || event.key === 'Backspace') { shapes = shapes.filter(s => s.id !== selectedId); selectedId = null; }
    else return;
    event.preventDefault();
  }
</script>
<svelte:window onkeydown={onKeydown} onkeyup={onKeyup} onblur={() => {spaceHeld=false;panning=null;}}/>
<div class="app" style:--brand-accent={brand.accent}>
  <header><strong>◆ {brand.name}</strong><span>Untitled Design</span><div class="history"><button onclick={() => brandingOpen = !brandingOpen} aria-expanded={brandingOpen}>Branding</button><button onclick={saveProject}>Save</button><button onclick={() => fileInput.click()}>Open</button><input type="file" accept=".json,application/json" hidden bind:this={fileInput} onchange={openProject}/><button onclick={undo} disabled={undoStack.length===0}>Undo</button><button onclick={redo} disabled={redoStack.length===0}>Redo</button><button disabled>Export</button></div></header>
  {#if brandingOpen}
    <section class="brand-settings" aria-label="Brand settings">
      <label>Product name <input maxlength="80" bind:value={draftName}/></label>
      <label>Accent color <input type="color" bind:value={draftAccent}/></label>
      <button onclick={() => applyBrand()}>Apply brand</button>
      <button onclick={() => applyBrand(true)}>Restore defaults</button>
      <button onclick={exportBrand}>Export saved brand</button>
      <label>Import brand profile <input type="file" accept=".json,application/json" onchange={importBrand}/></label>
      <span role="status">{brandStatus}</span>
    </section>
  {/if}
  <nav aria-label="Design tools">{#each tools as t}<button class:active={tool===t} onclick={() => tool=t}>{t}</button>{/each}</nav>
  <div class="workspace">
    <aside><h3>Layers</h3>{#each [...shapes].reverse() as shape (shape.id)}<button class:active={selectedId===shape.id} class="layer" onclick={() => {selectedId=shape.id;tool='Select';}}>{shape.kind} {shape.id}</button>{/each}<h3>Assets</h3><p>Coming soon</p></aside>
    <main><div class="viewport" role="region" aria-label="Canvas pan surface" class:panning={panning !== null} class:pan-ready={spaceHeld} onpointerdown={panStart} onpointermove={panMove} onpointerup={panEnd} onpointercancel={panEnd}><div class="artboard" role="presentation" onclick={onCanvasClick} style:transform={`translate(${panX}px, ${panY}px) scale(${zoom/100})`}>
      {#each shapes as shape (shape.id)}<button class="shape" class:selected={selectedId===shape.id} onpointerdown={(event) => startDrag(event, shape)} onpointermove={moveDrag} onpointerup={endDrag} onpointercancel={endDrag} aria-label={`${shape.kind} ${shape.id}`} style:left={`${shape.x}px`} style:top={`${shape.y}px`} style:width={`${shape.width}px`} style:height={`${shape.height}px`} style:background={shape.color} style:border-radius={shape.kind==='Ellipse'?'50%':'4px'} onclick={(e) => {e.stopPropagation();selectedId=shape.id;tool='Select';}}></button>{/each}
    </div></div><p class="hint">Choose a shape tool and click the canvas to add it. Drag shapes or use arrow keys. Pan with middle mouse or Space + drag. Undo/redo with Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z.</p></main>
    <aside><h3>Properties</h3><p>Tool: {tool}</p><label for="zoom">Zoom: {zoom}%</label><input id="zoom" type="range" min="25" max="200" bind:value={zoom}/><button onclick={resetView}>Reset view</button>{#if selected}<h3>Selected {selected.kind}</h3><label>X <input type="number" value={selected.x} onchange={(e) => updateSelected('x', e.currentTarget.valueAsNumber)}/></label><label>Y <input type="number" value={selected.y} onchange={(e) => updateSelected('y', e.currentTarget.valueAsNumber)}/></label><label>Width <input type="number" min="1" value={selected.width} onchange={(e) => updateSelected('width', e.currentTarget.valueAsNumber)}/></label><label>Height <input type="number" min="1" value={selected.height} onchange={(e) => updateSelected('height', e.currentTarget.valueAsNumber)}/></label><label>Fill <input type="color" value={selected.color} onchange={(e) => updateColor(e.currentTarget.value)}/></label>{:else}<p>No selection</p>{/if}</aside>
  </div><footer>{brand.name} <span role="status">{fileStatus}</span></footer>
</div>
<style>
:global(*){box-sizing:border-box}:global(body){margin:0;background:#171c26;color:#e7eaf0;font-family:system-ui,sans-serif}:global(button){background:#2c3444;border:1px solid #414c61;color:inherit;border-radius:6px;padding:8px 12px;cursor:pointer}:global(button:focus-visible){outline:2px solid #8fb5ff}.history{display:flex;gap:8px}.app{height:100vh;display:flex;flex-direction:column}header{display:flex;justify-content:space-between;align-items:center;padding:12px 20px;border-bottom:1px solid #3b4558}nav{display:flex;gap:8px;padding:10px 16px;border-bottom:1px solid #3b4558}.active{background:var(--brand-accent);color:white;text-shadow:0 1px 3px #000,0 0 3px #000}.brand-settings{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px 16px;border-bottom:1px solid #3b4558}.brand-settings label{display:flex;align-items:center;gap:8px}.workspace{flex:1;min-height:0;display:grid;grid-template-columns:210px minmax(0,1fr) 230px}aside{padding:18px;border-right:1px solid #3b4558;font-size:13px;color:#b7c1d1;overflow:auto}aside:last-child{border-left:1px solid #3b4558;border-right:0}h3{text-transform:uppercase;letter-spacing:1px;font-size:12px}.layer{display:block;width:100%;text-align:left;margin:6px 0}main{background:#242c39;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:auto;padding:25px}.viewport{width:720px;height:450px;display:grid;place-items:center;flex-shrink:0;touch-action:none}.viewport.pan-ready{cursor:grab}.viewport.panning{cursor:grabbing}.artboard{position:relative;background:#f8fafc;width:720px;height:450px;box-shadow:0 12px 45px #0007;transform-origin:center}.shape{position:absolute;border:2px solid transparent;padding:0;touch-action:none;cursor:grab}.shape:active{cursor:grabbing}.shape.selected{outline:3px solid #3e9bff;outline-offset:3px}.hint{font-size:12px;color:#b7c1d1}aside label{display:block;margin:12px 0}aside input[type=number]{display:block;width:100%;padding:6px;background:#232b39;border:1px solid #64718a;border-radius:4px;color:white}footer{padding:9px 16px;border-top:1px solid #3b4558;font-size:11px;color:#a9b4c5}
</style>
