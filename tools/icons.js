// App-Symbole aus dem Spiel rendern (blaues GT6-Coupé vor Sonnenuntergang) – Aufruf über harness.py, Ausgabe als Data-URLs
const icon = N => {
  const cv = document.createElement('canvas'); cv.width = N; cv.height = N; const g = cv.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, N); gr.addColorStop(0, '#2a1f5a'); gr.addColorStop(0.55, '#c8507a'); gr.addColorStop(0.56, '#ffb060'); gr.addColorStop(0.62, '#1a1c2c'); gr.addColorStop(1, '#0d0f1a');
  g.fillStyle = gr; g.fillRect(0, 0, N, N);
  g.fillStyle = '#ffcd75'; g.beginPath(); g.arc(N * 0.72, N * 0.5, N * 0.14, Math.PI, 0); g.fill();
  g.fillStyle = '#3a3e52'; g.fillRect(0, N * 0.8, N, N * 0.03);
  const B = BODIES.gt6, L = LEGEND_LOOK.gt6, d = Object.assign(oppDesign(B.cls, 'gt6', L.color, '#f4f4f4', {}), L);
  const s = renderCar(d, { angle: 0, lights: true, sc: 4 });
  const K = (N * 0.9) / s.W; g.imageSmoothingEnabled = N > 300;
  g.drawImage(s.cv, (N - s.W * K) / 2, N * 0.81 - s.gy * K, s.W * K, s.H * K);
  return cv.toDataURL('image/png');
};
return { i180: icon(180), i192: icon(192), i512: icon(512) };
