export interface MuraqqaCardOptions {
  firstLine: string;
  secondLine: string;
  poet: string;
  poemTitle: string;
  channelTitleFa: string;
  frequencyLabel: string;
  reciter?: string;
}

function drawEightPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 8
) {
  ctx.beginPath();
  const step = Math.PI / points;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = i * step - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawCornerLachak(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scaleX: number,
  scaleY: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX, scaleY);

  // Outer gold quarter-arch spandrel
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(145, 0);
  ctx.quadraticCurveTo(92, 22, 68, 68);
  ctx.quadraticCurveTo(22, 92, 0, 145);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, 0, 120, 120);
  grad.addColorStop(0, 'rgba(212, 175, 55, 0.34)');
  grad.addColorStop(0.55, 'rgba(20, 184, 166, 0.22)');
  grad.addColorStop(1, 'rgba(159, 18, 57, 0.16)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner filigree star
  drawEightPointStar(ctx, 44, 44, 22, 10, 8);
  ctx.fillStyle = 'rgba(243, 210, 102, 0.28)';
  ctx.fill();
  ctx.strokeStyle = '#f3d266';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Turquoise jewel dot
  ctx.beginPath();
  ctx.arc(44, 44, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#14b8a6';
  ctx.fill();

  ctx.restore();
}

function wrapPersianLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

/**
 * Renders an ornate Safavid/Qajar Tazhib gold-framed Muraqqa calligraphy card
 * onto an HTML5 Canvas (1080x1350 museum archival proportion).
 */
export function renderMuraqqaCanvas(
  canvas: HTMLCanvasElement,
  options: MuraqqaCardOptions
): void {
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Deep Lapis Lazuli ground with radial illumination glow
  const bg = ctx.createRadialGradient(W / 2, H * 0.44, 60, W / 2, H / 2, H * 0.78);
  bg.addColorStop(0, '#0e1b3a');
  bg.addColorStop(0.55, '#081026');
  bg.addColorStop(1, '#040813');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Subtle geometric Girih star tessellation
  ctx.save();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.065)';
  ctx.lineWidth = 1;
  const step = 108;
  for (let y = 0; y <= H + step; y += step) {
    for (let x = 0; x <= W + step; x += step) {
      drawEightPointStar(ctx, x, y, 42, 18, 8);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3. Double-hairline Burnished Gold Leaf Borders (Jadval)
  const pad1 = 44;
  const pad2 = 62;
  const pad3 = 76;

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 3;
  ctx.strokeRect(pad1, pad1, W - pad1 * 2, H - pad1 * 2);

  ctx.strokeStyle = 'rgba(20, 184, 166, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad2, pad2, W - pad2 * 2, H - pad2 * 2);

  ctx.strokeStyle = '#f3d266';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad3, pad3, W - pad3 * 2, H - pad3 * 2);

  // 4. Four Corner Spandrels (Lachak-Toranj)
  drawCornerLachak(ctx, pad3, pad3, 1, 1);
  drawCornerLachak(ctx, W - pad3, pad3, -1, 1);
  drawCornerLachak(ctx, pad3, H - pad3, 1, -1);
  drawCornerLachak(ctx, W - pad3, H - pad3, -1, -1);

  // 5. Crown Shamsa Medallion at top center
  const shamsaY = 230;
  ctx.save();
  drawEightPointStar(ctx, W / 2, shamsaY, 96, 54, 16);
  const shamsaGrad = ctx.createRadialGradient(W / 2, shamsaY, 12, W / 2, shamsaY, 96);
  shamsaGrad.addColorStop(0, 'rgba(159, 18, 57, 0.72)');
  shamsaGrad.addColorStop(0.55, 'rgba(212, 175, 55, 0.25)');
  shamsaGrad.addColorStop(1, 'rgba(20, 184, 166, 0.16)');
  ctx.fillStyle = shamsaGrad;
  ctx.fill();
  ctx.strokeStyle = '#f3d266';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(W / 2, shamsaY, 46, 0, Math.PI * 2);
  ctx.fillStyle = '#070e21';
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f3d266';
  ctx.font = '700 32px Amiri, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillText('شباهنگ', W / 2, shamsaY + 2);
  ctx.restore();

  // 6. Central Illuminated Calligraphy Cartouche (Katibeh)
  const boxX = 128;
  const boxY = 395;
  const boxW = W - 256;
  const boxH = 540;

  ctx.save();
  ctx.fillStyle = 'rgba(6, 11, 25, 0.84)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(20, 184, 166, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(boxX + 12, boxY + 12, boxW - 24, boxH - 24, 18);
  ctx.stroke();
  ctx.restore();

  // 7. Render Persian Couplet in Amiri
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 54px Amiri, Georgia, serif';

  const maxTextWidth = boxW - 110;
  const lines1 = wrapPersianLine(ctx, options.firstLine, maxTextWidth);
  const lines2 = options.secondLine ? wrapPersianLine(ctx, options.secondLine, maxTextWidth) : [];
  const allBlocks = [
    ...lines1.map((l) => ({ text: l, isSecond: false })),
    ...lines2.map((l) => ({ text: l, isSecond: true })),
  ];

  const lineHeight = 86;
  const gapBetweenHemistichs = lines2.length > 0 ? 36 : 0;
  const totalHeight = allBlocks.length * lineHeight + gapBetweenHemistichs;
  let yCursor = boxY + (boxH - totalHeight) / 2 + lineHeight / 2;

  ctx.shadowColor = 'rgba(243, 210, 102, 0.22)';
  ctx.shadowBlur = 16;

  let drewDivider = false;
  allBlocks.forEach((block) => {
    if (block.isSecond && !drewDivider) {
      // Tiny ornamental gold diamond divider between hemistichs
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
      ctx.lineWidth = 1.5;
      const divY = yCursor - lineHeight / 2 + gapBetweenHemistichs / 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 140, divY);
      ctx.lineTo(W / 2 - 18, divY);
      ctx.moveTo(W / 2 + 18, divY);
      ctx.lineTo(W / 2 + 140, divY);
      ctx.stroke();

      drawEightPointStar(ctx, W / 2, divY, 9, 4, 4);
      ctx.fillStyle = '#14b8a6';
      ctx.fill();
      ctx.restore();

      yCursor += gapBetweenHemistichs;
      drewDivider = true;
    }

    ctx.fillStyle = block.isSecond ? '#f5ecd7' : '#f3d266';
    ctx.fillText(block.text, W / 2, yCursor);
    yCursor += lineHeight;
  });
  ctx.restore();

  // 8. Poet & Poem Attribution Cartouche below
  const attrY = 1035;
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#d4af37';
  ctx.font = '700 38px Amiri, serif';
  ctx.fillText(options.poet, W / 2, attrY);

  ctx.fillStyle = '#cbbd9c';
  ctx.font = '400 24px Vazirmatn, sans-serif';
  const metaLine = [options.poemTitle, options.reciter ? `با صدای ${options.reciter}` : '']
    .filter(Boolean)
    .join('  •  ');
  ctx.fillText(metaLine, W / 2, attrY + 56);

  // Bottom seal
  ctx.direction = 'ltr';
  ctx.fillStyle = 'rgba(212, 175, 55, 0.78)';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(
    `SHABAHANG LIVE RADIO  //  ${options.frequencyLabel}  //  KEYXERXES`,
    W / 2,
    H - 122
  );
  ctx.restore();
}
