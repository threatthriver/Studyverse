export interface FocusReceiptInput {
  displayName: string;
  todayMinutes: number;
  activeStreakDays: number;
  tasksCompleted: number;
  topTagLabel?: string;
  roomTitle?: string;
}

export async function downloadFocusReceipt(input: FocusReceiptInput): Promise<void> {
  const width = 800;
  const height = 460;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0E0722');
  bg.addColorStop(0.55, '#190F36');
  bg.addColorStop(1, '#24124D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle glow orbs
  const orb1 = ctx.createRadialGradient(140, 90, 10, 140, 90, 220);
  orb1.addColorStop(0, 'rgba(46, 107, 255, 0.28)');
  orb1.addColorStop(1, 'rgba(46, 107, 255, 0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, width, height);

  const orb2 = ctx.createRadialGradient(670, 360, 10, 670, 360, 240);
  orb2.addColorStop(0, 'rgba(138, 43, 226, 0.28)');
  orb2.addColorStop(1, 'rgba(138, 43, 226, 0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, width, height);

  // Card container
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(28, 28, width - 56, height - 56, 24);
  ctx.fillStyle = 'rgba(25, 15, 54, 0.72)';
  ctx.fill();
  ctx.stroke();

  // Header
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('STUDYVERSE // FOCUS RECEIPT', 58, 82);

  const dateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  ctx.fillStyle = '#A39CC2';
  ctx.font = '500 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${input.displayName}  •  ${dateStr}`, 58, 114);

  // Stat boxes
  const hours = (input.todayMinutes / 60).toFixed(1);
  const stats = [
    {
      label: 'FOCUS TODAY',
      value: input.todayMinutes >= 60 ? `${hours}h` : `${input.todayMinutes}m`,
      accent: '#60A5FA',
    },
    {
      label: 'STREAK',
      value: `${input.activeStreakDays}d`,
      accent: '#FB923C',
    },
    {
      label: 'TASKS DONE',
      value: `${input.tasksCompleted}`,
      accent: '#34D399',
    },
  ];

  const boxW = 210;
  const boxH = 128;
  const startX = 58;
  const startY = 152;
  stats.forEach((s, idx) => {
    const x = startX + idx * (boxW + 27);
    ctx.beginPath();
    ctx.roundRect(x, startY, boxW, boxH, 16);
    ctx.fillStyle = 'rgba(14, 7, 34, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(76, 56, 138, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#9E95C2';
    ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(s.label, x + 20, startY + 34);

    ctx.fillStyle = s.accent;
    ctx.font = 'bold 44px system-ui, -apple-system, sans-serif';
    ctx.fillText(s.value, x + 20, startY + 96);
  });

  // Meta pills
  const metaText = [
    input.topTagLabel ? `Top Focus: ${input.topTagLabel}` : null,
    input.roomTitle ? `Room: ${input.roomTitle}` : null,
  ]
    .filter(Boolean)
    .join('   •   ');

  if (metaText) {
    ctx.fillStyle = '#D6CEFF';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(metaText, 58, 336);
  }

  // Footer
  ctx.strokeStyle = 'rgba(76, 56, 138, 0.5)';
  ctx.beginPath();
  ctx.moveTo(58, 366);
  ctx.lineTo(width - 58, 366);
  ctx.stroke();

  ctx.fillStyle = '#9E95C2';
  ctx.font = '600 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('Lock in together at studyverse-swart.vercel.app', 58, 402);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `studyverse-focus-${new Date().toISOString().slice(0, 10)}.png`;
  a.click();
  URL.revokeObjectURL(url);
}
