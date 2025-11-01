let stockfish: any = null;

self.onmessage = async (event: MessageEvent) => {
  const { command, fen, depth, id } = event.data;

  if (!stockfish) {
    // @ts-ignore
    const { WASM } = await import('stockfish');
    stockfish = new WASM();
  }

  if (command === 'position') {
    stockfish.postMessage(`position fen ${fen}`);
  } else if (command === 'go') {
    stockfish.postMessage(`go depth ${depth}`);

    stockfish.onmessage = (msg: string) => {
      if (msg.startsWith('bestmove')) {
        const move = msg.split(' ')[1];
        self.postMessage({ id, bestMove: move, status: 'complete' });
      } else if (msg.includes('info')) {
        self.postMessage({ id, info: msg, status: 'thinking' });
      }
    };
  } else if (command === 'quit') {
    stockfish.postMessage('quit');
  }
};
