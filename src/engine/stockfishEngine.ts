export interface CandidateMove {
  uci: string;
  scoreCp: number; // Centipawns from side-to-move perspective (mate converted to +/-30000)
  pv: string[];
}

export interface SearchOptions {
  fen: string;
  skillLevel: number; // 0..20
  depth: number; // 1..16
  movetimeMs: number;
  multiPv: number; // 1..5
  contempt?: number;
}

export interface ChessEngineAdapter {
  searchTopMoves(options: SearchOptions): Promise<CandidateMove[]>;
  terminate(): void;
}

export class StockfishWasmEngine implements ChessEngineAdapter {
  private worker: Worker | null = null;
  private readyPromise: Promise<void> | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  private resolveEngineUrl(): string {
    if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
      return chrome.runtime.getURL('engine/stockfish.js');
    }
    return '/engine/stockfish.js';
  }

  private ensureWorker(): Promise<void> {
    if (this.readyPromise) return this.readyPromise;

    this.readyPromise = new Promise<void>((resolve, reject) => {
      if (typeof Worker === 'undefined') {
        reject(new Error('Web Worker is unavailable in this environment.'));
        return;
      }

      try {
        const worker = new Worker(this.resolveEngineUrl());
        this.worker = worker;

        let uciOk = false;
        const timeout = setTimeout(() => {
          reject(new Error('Stockfish initialization timed out.'));
        }, 4000);

        const onMessage = (event: MessageEvent<string>) => {
          const line = String(event.data ?? '').trim();
          if (line === 'uciok') {
            uciOk = true;
            worker.postMessage('isready');
          } else if (line === 'readyok' && uciOk) {
            clearTimeout(timeout);
            worker.removeEventListener('message', onMessage);
            resolve();
          }
        };

        worker.addEventListener('message', onMessage);
        worker.addEventListener('error', (err) => {
          clearTimeout(timeout);
          reject(new Error(err.message || 'Stockfish worker error.'));
        });

        worker.postMessage('uci');
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Failed to start Stockfish worker.'));
      }
    });

    return this.readyPromise;
  }

  public searchTopMoves(options: SearchOptions): Promise<CandidateMove[]> {
    const task = this.queue.then(() => this.runSearch(options));
    this.queue = task.catch(() => undefined);
    return task;
  }

  private async runSearch(options: SearchOptions): Promise<CandidateMove[]> {
    await this.ensureWorker();
    const worker = this.worker;
    if (!worker) throw new Error('Stockfish worker missing.');

    return new Promise<CandidateMove[]>((resolve, reject) => {
      const candidates = new Map<number, CandidateMove>();
      let fallbackBestMove: string | null = null;

      const timeout = setTimeout(() => {
        worker.removeEventListener('message', onMessage);
        if (candidates.size > 0) {
          resolve(Array.from(candidates.values()).sort((a, b) => b.scoreCp - a.scoreCp));
        } else if (fallbackBestMove) {
          resolve([{ uci: fallbackBestMove, scoreCp: 0, pv: [fallbackBestMove] }]);
        } else {
          reject(new Error('Stockfish search timed out.'));
        }
      }, Math.max(2500, options.movetimeMs + 2500));

      const onMessage = (event: MessageEvent<string>) => {
        const line = String(event.data ?? '').trim();
        if (!line) return;

        if (line.startsWith('info ') && line.includes(' pv ')) {
          const multipvMatch = line.match(/\bmultipv\s+(\d+)/);
          const multipv = multipvMatch ? Number(multipvMatch[1]) : 1;

          let scoreCp = 0;
          const cpMatch = line.match(/\bscore cp\s+(-?\d+)/);
          const mateMatch = line.match(/\bscore mate\s+(-?\d+)/);
          if (cpMatch) {
            scoreCp = Number(cpMatch[1]);
          } else if (mateMatch) {
            const mateIn = Number(mateMatch[1]);
            scoreCp = mateIn >= 0 ? 30000 - mateIn * 100 : -30000 - mateIn * 100;
          }

          const pvIndex = line.indexOf(' pv ');
          const pv = line
            .slice(pvIndex + 4)
            .trim()
            .split(/\s+/)
            .filter(Boolean);

          if (pv.length > 0) {
            candidates.set(multipv, { uci: pv[0], scoreCp, pv });
          }
        } else if (line.startsWith('bestmove ')) {
          clearTimeout(timeout);
          worker.removeEventListener('message', onMessage);
          const parts = line.split(/\s+/);
          fallbackBestMove = parts[1] && parts[1] !== '(none)' ? parts[1] : null;

          const sorted = Array.from(candidates.entries())
            .sort((a, b) => a[0] - b[0])
            .map(([, c]) => c);

          if (sorted.length > 0) {
            resolve(sorted);
          } else if (fallbackBestMove) {
            resolve([{ uci: fallbackBestMove, scoreCp: 0, pv: [fallbackBestMove] }]);
          } else {
            resolve([]);
          }
        }
      };

      worker.addEventListener('message', onMessage);

      const skill = Math.max(0, Math.min(20, Math.round(options.skillLevel)));
      const multiPv = Math.max(1, Math.min(5, Math.round(options.multiPv)));
      const depth = Math.max(1, Math.min(16, Math.round(options.depth)));

      worker.postMessage(`setoption name Skill Level value ${skill}`);
      worker.postMessage(`setoption name MultiPV value ${multiPv}`);
      if (typeof options.contempt === 'number') {
        worker.postMessage(`setoption name Contempt value ${Math.round(options.contempt)}`);
      }
      worker.postMessage(`position fen ${options.fen}`);
      worker.postMessage(`go depth ${depth} movetime ${Math.max(80, Math.round(options.movetimeMs))}`);
    });
  }

  public terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.readyPromise = null;
  }
}
