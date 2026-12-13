import { useGameStore } from '../store/useGameStore';
import { FreeKick3D } from './FreeKick3D';
import { PenaltyKeeper } from './PenaltyKeeper';
import { CrossbarRhythm } from './CrossbarRhythm';
import { CounterBlitz } from './CounterBlitz';

export function MinigameHost() {
  const activeMinigame = useGameStore((s) => s.activeMinigame);
  const finishHalftimeMinigame = useGameStore((s) => s.finishHalftimeMinigame);
  const triggerBulletTimeGoal = useGameStore((s) => s.triggerBulletTimeGoal);
  const awardTrainingCoins = useGameStore((s) => s.awardTrainingCoins);

  if (!activeMinigame) return null;

  const { id, source } = activeMinigame;

  const handleComplete = (result) => {
    if (source === 'power_shot') {
      triggerBulletTimeGoal(result.scored, result.coins);
    } else if (source === 'halftime') {
      finishHalftimeMinigame({ coinsWon: result.coins, bonusGoal: result.scored });
    } else {
      awardTrainingCoins(result.coins);
      useGameStore.setState({ activeMinigame: null });
    }
  };

  const handleClose = () => {
    useGameStore.setState({ activeMinigame: null });
  };

  if (id === 'free_kick') {
    return <FreeKick3D source={source} onComplete={handleComplete} onClose={handleClose} />;
  }
  if (id === 'penalty_keeper') {
    return <PenaltyKeeper source={source} onComplete={handleComplete} onClose={handleClose} />;
  }
  if (id === 'crossbar_rhythm') {
    return <CrossbarRhythm source={source} onComplete={handleComplete} onClose={handleClose} />;
  }
  if (id === 'counter_blitz') {
    return <CounterBlitz source={source} onComplete={handleComplete} onClose={handleClose} />;
  }
  return null;
}
