import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from '../App';

describe('App Twitter-style multi-tab workspace rendering', () => {
  it('mounts Timeline, Studio, and Sync workspaces cleanly without any Calendar tab', async () => {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    render(<App />);
    expect((await screen.findAllByText(/メディア一気見/i)).length).toBeGreaterThanOrEqual(1);
    expect(document.getElementById('nav-tab-calendar')).toBeNull();

    // Switch to Media tab inside Twitter Blog workspace
    const mediaTab = document.getElementById('feed-tab-media');
    expect(mediaTab).toBeTruthy();
    fireEvent.click(mediaTab!);
    expect(await screen.findByText(/すべてのメディアを一気見/i)).toBeInTheDocument();

    // Switch to Studio & Sync main tabs
    fireEvent.click(document.getElementById('nav-tab-studio')!);
    expect(await screen.findByText(/UI \/ UX・背景・3Dスタジオ/i)).toBeInTheDocument();

    fireEvent.click(document.getElementById('nav-tab-sync')!);
    expect(await screen.findByText(/ローカル ⇄ オンライン同期 & アプリ化/i)).toBeInTheDocument();
  });
});
