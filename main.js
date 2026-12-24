const $ = selector => document.querySelector(selector);
const menu = $('#menu');
function toggleMenu(show) {
  $('nav').classList.toggle('open', show);
  menu.setAttribute('aria-expanded', show);
  menu.textContent = show ? '×' : '☰';
}
menu.onclick = () => toggleMenu(!$('nav').classList.contains('open'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleMenu(false); });
document.addEventListener('keydown', e => { if(e.key === 'Escape') toggleMenu(false); });

const rail = $('.rail'), modal = $('dialog');
rail.querySelectorAll('article').forEach(card => {
  card.querySelector('button').onclick = () => {
    $('#title').textContent = card.querySelector('h3').textContent;
    modal.querySelector('div').replaceChildren(card.querySelector('template').content.cloneNode(true));
    modal.showModal();
    modal.scrollTop = 0;
  };
});
$('#close').onclick = () => modal.close();
modal.onclick = e => {
  const box = modal.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) modal.close();
};
const motion = matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('.arrows button').forEach((button,index) => {
  button.onclick = () => {
    const max = rail.scrollWidth - rail.clientWidth;
    if(max < 2) {
      if(index) rail.append(rail.firstElementChild);
      else rail.prepend(rail.lastElementChild);
      if(!motion.matches) rail.animate([{opacity:.55},{opacity:1}],{duration:280});
      return;
    }
    const step = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
    const left = index ? (rail.scrollLeft >= max-2 ? 0 : rail.scrollLeft+step)
                       : (rail.scrollLeft <= 2 ? max : rail.scrollLeft-step);
    rail.scrollTo({left,behavior:motion.matches?'instant':'smooth'});
  };
});
const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
  if(entry.isIntersecting) {
    entry.target.classList.add('visible');
    reveal.unobserve(entry.target);
  }
}));
document.querySelectorAll('.split, .rail').forEach(el => reveal.observe(el));

// Project a trefoil's normal discs onto the canvas and paint back to front.
const canvas = $('canvas'), ctx = canvas.getContext('2d'), spin = $('#spin');
const {sin,cos,PI,hypot} = Math;
let angle = .16, drag = null, paused = motion.matches, visible = false, frame, last = 0;
function draw() {
  const roll = -.37 + .15*sin(angle), tilt = .32*cos(angle);
  function point(t) {
    const x = sin(t)+2*sin(2*t), y = cos(t)-2*cos(2*t), z = -1.17*sin(3*t);
    const u = x*cos(angle)+z*sin(angle), v = z*cos(angle)-x*sin(angle);
    const w = y*cos(tilt)-v*sin(tilt);
    return [u*cos(roll)-w*sin(roll), u*sin(roll)+w*cos(roll), v*cos(tilt)+y*sin(tilt)];
  }
  ctx.clearRect(0,0,1120,1000);
  const rings = [];
  for(let i=0;i<248;i++) {
    const t = i*PI/124, [x,y,z] = point(t), [a,b,c] = point(t+.001);
    const nz = Math.abs(c-z)/hypot(a-x,b-y,c-z);
    rings.push({x,y,z,phi:Math.atan2(b-y,a-x),nz});
  }
  const xs = rings.map(r=>r.x), ys = rings.map(r=>r.y);
  const mx = (Math.min(...xs)+Math.max(...xs))/2, my = (Math.min(...ys)+Math.max(...ys))/2;
  const scale = Math.min(1080/(Math.max(...xs)-Math.min(...xs)+1.55),930/(Math.max(...ys)-Math.min(...ys)+1.55));
  ctx.save();
  ctx.translate(560,500);
  ctx.scale(scale,scale);
  rings.sort((a,b)=>a.z-b.z).forEach(({x,y,z,phi,nz})=>{
    ctx.save();
    ctx.translate(x-mx,y-my);
    ctx.rotate(phi);
    const r = .73, width = r*hypot(nz,.095);
    ctx.scale(width,r);
    const lx = (-.5*cos(phi)-.86*sin(phi))*width/r, ly = .5*sin(phi)-.86*cos(phi);
    const grad = ctx.createLinearGradient(-lx,-ly,lx,ly);
    const light = Math.max(.45,Math.min(1,.82+.14*z));
    for (const [pos,red,green,blue] of [[0,145,26,0],[.24,222,48,1],[.57,255,83,10],[.86,255,148,63],[1,255,89,13]]) {
      grad.addColorStop(pos,'rgb('+[red*light,green*light,blue*light].join(',')+')');
    }
    ctx.beginPath();
    ctx.arc(0,0,1,0,2*PI);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = .036;
    ctx.strokeStyle = 'rgba(107,23,0,.72)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0,0,.954,0,PI*2);
    ctx.strokeStyle = 'rgba(255,201,138,.51)';
    ctx.lineWidth = .019;
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
}
function tick(time) {
  if(time-last >= 32) {
    angle += Math.min(time-last,50)*.00016;
    last = time;
    draw();
  }
  frame = requestAnimationFrame(tick);
}
function playback() {
  cancelAnimationFrame(frame);
  if(!paused && visible && drag === null && !document.hidden) frame = requestAnimationFrame(tick);
  spin.textContent = paused ? '▶' : 'Ⅱ';
  spin.title = paused ? 'Включить вращение' : 'Приостановить вращение';
  spin.setAttribute('aria-label',spin.title);
}
spin.onclick = () => { paused = !paused; playback(); };
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId);
  drag = e.clientX;
  playback();
};
canvas.onpointermove = e => {
  if(drag === null) return;
  angle += (e.clientX-drag)*.011;
  drag = e.clientX;
  draw();
};
canvas.onlostpointercapture = () => { drag = null; playback(); };
motion.onchange = () => { paused = motion.matches; playback(); };
document.addEventListener('visibilitychange',playback);
new IntersectionObserver(([entry]) => {visible = entry.isIntersecting;playback();}).observe(canvas);
draw();
playback();
