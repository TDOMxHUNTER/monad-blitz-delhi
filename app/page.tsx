import { GameModeSelector } from '@/components/GameModeSelector';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import Link from 'next/link';

export default function Home() {
  return (
    <div>
      <div style={{ position: 'absolute', top: '1rem', right: '1rem' }}>
        <ConnectButton />
      </div>
      <GameModeSelector />
      <div className="text-center mt-[-2rem] pb-4">
        <Link href="/leaderboard" className="text-lg text-blue-400 hover:text-blue-300">
          View Leaderboard
        </Link>
      </div>
    </div>
  );
}
