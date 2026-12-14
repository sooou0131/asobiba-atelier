import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from '../App';

describe('App multi-tab workspace rendering', () => {
  it('mounts Blog, Calendar, Studio, and Sync workspaces cleanly when switching tabs', async () => {
    // Mock canvas getContext cleanly in jsdom
    HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    render(<App />);
    expect(await screen.findByText(/sooou`s vlog ブログ & ノート/i)).toBeInTheDocument();

    fireEvent.click(document.getElementById('nav-tab-calendar')!);
    expect(await screen.findByText(/勉強ログ & デイリーカレンダー/i)).toBeInTheDocument();

    fireEvent.click(document.getElementById('nav-tab-studio')!);
    expect(await screen.findByText(/UI \/ UX・背景・3Dスタジオ/i)).toBeInTheDocument();

    fireEvent.click(document.getElementById('nav-tab-sync')!);
    expect(await screen.findByText(/ローカル ⇄ オンライン同期 & アプリ化/i)).toBeInTheDocument();
  });
});
