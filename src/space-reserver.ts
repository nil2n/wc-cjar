/**
 * Reserves bottom padding on `document.body` (and exposes `--cjar-banner-height` on `:root`)
 * while a floating consent banner is visible so page content at the bottom remains readable.
 */
export class BannerSpaceReserver {
  private activeBanner: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private windowResizeHandler: (() => void) | null = null;
  private rafId: number | null = null;
  private savedInlinePaddingBottom: string | null = null;
  private basePaddingBottom = 0;
  private hasApplied = false;

  sync(enabled: boolean, banner: HTMLElement | null, visible: boolean): void {
    if (!enabled || !banner || !visible || !banner.isConnected || typeof document === 'undefined') {
      this.clear();
      return;
    }

    const bannerChanged = this.activeBanner !== banner;
    this.activeBanner = banner;

    if (bannerChanged) {
      this.detachObservers();
      this.attachObservers(banner);
    }

    const space = this.measureSpace(banner);
    if (space > 0) {
      this.applySpace(space);
    } else if (this.rafId === null && typeof requestAnimationFrame === 'function') {
      this.rafId = requestAnimationFrame(() => {
        this.rafId = null;
        if (this.activeBanner) {
          const measured = this.measureSpace(this.activeBanner);
          if (measured > 0) {
            this.applySpace(measured);
          }
        }
      });
    }
  }

  clear(): void {
    this.detachObservers();
    this.activeBanner = null;
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.hasApplied && typeof document !== 'undefined') {
      const body = document.body;
      if (body) {
        body.style.paddingBottom = this.savedInlinePaddingBottom ?? '';
      }
      document.documentElement?.style.removeProperty('--cjar-banner-height');
    }
    this.hasApplied = false;
    this.savedInlinePaddingBottom = null;
    this.basePaddingBottom = 0;
  }

  destroy(): void {
    this.clear();
  }

  private measureSpace(banner: HTMLElement): number {
    const rect = banner.getBoundingClientRect();
    if (rect.height > 0) {
      const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 0;
      const bottomGap = viewportHeight > 0 ? Math.max(0, viewportHeight - rect.bottom) : 0;
      return Math.ceil(rect.height + bottomGap);
    }
    return Math.ceil(banner.offsetHeight);
  }

  private applySpace(space: number): void {
    if (typeof document === 'undefined' || !document.body) {
      return;
    }
    const body = document.body;
    if (!this.hasApplied) {
      this.savedInlinePaddingBottom = body.style.paddingBottom;
      const computed =
        typeof getComputedStyle === 'function' ? getComputedStyle(body).paddingBottom : '0';
      this.basePaddingBottom = Number.parseFloat(computed) || 0;
      this.hasApplied = true;
    }
    body.style.paddingBottom = `${Math.ceil(this.basePaddingBottom + space)}px`;
    document.documentElement?.style.setProperty('--cjar-banner-height', `${space}px`);
  }

  private attachObservers(banner: HTMLElement): void {
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        if (this.activeBanner) {
          const space = this.measureSpace(this.activeBanner);
          if (space > 0) {
            this.applySpace(space);
          }
        }
      });
      this.resizeObserver.observe(banner);
    }

    if (typeof window !== 'undefined' && !this.windowResizeHandler) {
      this.windowResizeHandler = () => {
        if (this.activeBanner) {
          const space = this.measureSpace(this.activeBanner);
          if (space > 0) {
            this.applySpace(space);
          }
        }
      };
      window.addEventListener('resize', this.windowResizeHandler);
    }
  }

  private detachObservers(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.windowResizeHandler && typeof window !== 'undefined') {
      window.removeEventListener('resize', this.windowResizeHandler);
      this.windowResizeHandler = null;
    }
  }
}
