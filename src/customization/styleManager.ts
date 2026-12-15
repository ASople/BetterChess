import type { BetterChessConfig } from '../types/config';
import { AnimationsEngine } from './animationsEngine';
import { BackgroundEngine } from './backgroundEngine';
import { BoardEngine } from './boardEngine';
import { PiecesEngine } from './piecesEngine';

export class StyleManager {
  private backgroundEngine = new BackgroundEngine();
  private boardEngine = new BoardEngine();
  private piecesEngine = new PiecesEngine();
  private animationsEngine = new AnimationsEngine();

  public async applyAll(config: BetterChessConfig, doc: Document = document): Promise<void> {
    const enabled = config.settings.enabled;
    const perf = config.settings.performanceMode;
    const disableAnim = config.settings.disableAnimations;

    await Promise.all([
      this.backgroundEngine.apply(config.background, enabled, perf, doc),
      this.boardEngine.apply(config.board, enabled, doc),
      this.piecesEngine.apply(config.pieces, enabled, doc),
    ]);
    this.animationsEngine.apply(config.animations, enabled, perf, disableAnim, doc);
  }

  public removeAll(doc: Document = document): void {
    this.backgroundEngine.remove(doc);
    this.boardEngine.remove(doc);
    this.piecesEngine.remove(doc);
    this.animationsEngine.remove(doc);
  }
}
