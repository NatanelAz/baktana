import { useEffect, useRef } from 'react';
import { Chart, LineController, LineElement, PointElement, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Filler } from 'chart.js';

Chart.register(LineController, LineElement, PointElement, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Filler);

const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

/** Small, calm charts. Colors come from the design tokens so they work in light and dark mode. */
export function MiniChart({ type, labels, data, goal, label, unit, min }: { type: 'line' | 'bar'; labels: string[]; data: (number | null)[]; goal?: number; label: string; unit?: string; min?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const primary = css('--primary'), grid = css('--border'), text = css('--text-2'), soft = css('--primary-soft'), lav = css('--lav-ink');
    const datasets: never[] = [{
      label, data, borderColor: type === 'line' ? primary : undefined, backgroundColor: type === 'line' ? soft : primary,
      fill: type === 'line', tension: 0.35, pointRadius: 3, pointBackgroundColor: primary, borderWidth: 2.5, borderRadius: 6, spanGaps: true, maxBarThickness: 28,
    } as never];
    if (goal !== undefined) datasets.push({ label: 'goal', data: labels.map(() => goal), borderColor: lav, borderDash: [6, 6], pointRadius: 0, borderWidth: 1.5, fill: false } as never);
    const ch = new Chart(ref.current, {
      type, data: { labels, datasets },
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 500 },
        plugins: { legend: { display: false }, tooltip: { rtl: document.dir === 'rtl', callbacks: { label: (c) => `${c.formattedValue}${unit ? ' ' + unit : ''}` } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: text, font: { family: 'Heebo', size: 11 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 6 }, reverse: document.dir === 'rtl' },
          y: { grid: { color: grid }, border: { display: false }, ticks: { color: text, font: { family: 'Heebo', size: 11 }, maxTicksLimit: 5 }, position: document.dir === 'rtl' ? 'right' : 'left', suggestedMin: min, beginAtZero: type === 'bar' },
        },
      },
    });
    return () => ch.destroy();
  }, [type, labels, data, goal, label, unit, min]);
  return <div className="chart-box"><canvas ref={ref} role="img" aria-label={label} /></div>;
}
