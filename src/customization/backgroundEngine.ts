import { getMediaObjectUrl } from '../storage/mediaDb';
import type { BackgroundConfig } from '../types/config';

const BG_LAYER_ID = 'betterchess-bg-layer';
const BG_STYLE_ID = 'betterchess-bg-style';

export class BackgroundEngine {
  private visibilityHandler: (() => void) | null = null;
  private activeVideoEl: HTMLVideoElement | null = null;

  public async apply(
    bg: BackgroundConfig,
    enabled: boolean,
    performanceMode: boolean,
    doc: Document = document,
  ): Promise<void> {
    if (!enabled || bg.type === 'none') {
      this.remove(doc);
      return;
    }

    this.ensureTransparentShell(doc);
    let layer = doc.getElementById(BG_LAYER_ID) as HTMLDivElement | null;
    if (!layer) {
      layer = doc.createElement('div');
      layer.id = BG_LAYER_ID;
      doc.body.prepend(layer);
    }

    layer.style.position = 'fixed';
    layer.style.inset = '0';
    layer.style.zIndex = '0';
    layer.style.pointerEvents = 'none';
    layer.style.overflow = 'hidden';
    layer.style.opacity = `${Math.max(0.05, Math.min(1, bg.opacity / 100))}`;

    // Clear previous children cleanly
    layer.replaceChildren();
    this.activeVideoEl = null;

    const filterCss = `brightness(${bg.brightness}%) blur(${bg.blur}px)`;
    const transformCss = `scale(${bg.scale / 100})`;
    const objectPos = `${bg.posX}% ${bg.posY}%`;

    if (bg.type === 'gradient') {
      const gradDiv = doc.createElement('div');
      gradDiv.style.position = 'absolute';
      gradDiv.style.inset = '0';
      gradDiv.style.background = bg.gradient;
      gradDiv.style.filter = filterCss;
      gradDiv.style.transform = transformCss;
      layer.appendChild(gradDiv);
    } else if (bg.type === 'image' && bg.mediaId) {
      const url = await getMediaObjectUrl(bg.mediaId);
      if (url) {
        const img = doc.createElement('img');
        img.src = url;
        img.alt = '';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.style.objectPosition = objectPos;
        img.style.filter = filterCss;
        img.style.transform = transformCss;
        layer.appendChild(img);
      }
    } else if (bg.type === 'video' && bg.mediaId) {
      const url = await getMediaObjectUrl(bg.mediaId);
      if (url) {
        const video = doc.createElement('video');
        video.src = url;
        video.muted = true; // Always muted for smooth autoplay & browser policy
        video.loop = bg.loop;
        video.playsInline = true;
        video.autoplay = bg.animate && !performanceMode;
        video.style.width = '100%';
        video.style.height = '100%';
        video.style.objectFit = 'cover';
        video.style.objectPosition = objectPos;
        video.style.filter = filterCss;
        video.style.transform = transformCss;
        layer.appendChild(video);
        this.activeVideoEl = video;

        if (bg.animate && !performanceMode) {
          video.play().catch(() => {
            // Autoplay blocked fallback
          });
        } else {
          video.pause();
        }
      }
    }

    // Dimming overlay for board legibility
    if (bg.dim > 0) {
      const dimEl = doc.createElement('div');
      dimEl.style.position = 'absolute';
      dimEl.style.inset = '0';
      dimEl.style.background = `rgba(5, 7, 14, ${Math.min(0.92, bg.dim / 100)})`;
      layer.appendChild(dimEl);
    }

    this.bindVisibilityPause(bg, performanceMode, doc);
  }

  private bindVisibilityPause(
    bg: BackgroundConfig,
    performanceMode: boolean,
    doc: Document,
  ): void {
    if (this.visibilityHandler) {
      doc.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    if (!this.activeVideoEl || !bg.pauseOnHidden) return;

    this.visibilityHandler = () => {
      const video = this.activeVideoEl;
      if (!video) return;
      if (doc.hidden || !bg.animate || performanceMode) {
        video.pause();
      } else {
        video.play().catch(() => undefined);
      }
    };
    doc.addEventListener('visibilitychange', this.visibilityHandler);
  }

  private ensureTransparentShell(doc: Document): void {
    let styleEl = doc.getElementById(BG_STYLE_ID) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = BG_STYLE_ID;
      doc.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      body, .base-layout, .main-layout, .board-layout-main {
        background-color: transparent !important;
      }
      .board-layout-main, #board-layout-main, wc-chess-board, chess-board {
        position: relative;
        z-index: 1;
      }
    `;
  }

  public remove(doc: Document = document): void {
    if (this.visibilityHandler) {
      doc.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    this.activeVideoEl = null;
    doc.getElementById(BG_LAYER_ID)?.remove();
    doc.getElementById(BG_STYLE_ID)?.remove();
  }
}
