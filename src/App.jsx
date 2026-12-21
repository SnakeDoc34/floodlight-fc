import { useEffect, useState } from 'react';
import { StadiumScene } from './engine/StadiumScene';
import { useGameStore } from './store/useGameStore';
import { soundManager } from './engine/SoundManager';
import { useGamepad } from './engine/useGamepad';
import { MainMenu } from './components/MainMenu';
import { MatchHUD } from './components/MatchHUD';
import { TrainingGround } from './components/TrainingGround';
import { PackWalkout } from './components/PackWalkout';
import { LockerRoom } from './components/LockerRoom';
import { ParentReport } from './components/ParentReport';
import { SpecimenWalkout } from './components/SpecimenWalkout';
import { SettingsModal } from './components/SettingsModal';
import { MinigameHost } from './minigames/MinigameHost';

export function App() {
  const screen = useGameStore((s) => s.screen);
  const muted = useGameStore((s) => s.muted);
  const volume = useGameStore((s) => s.volume);
  const setGamepadName = useGameStore((s) => s.setGamepadName);

  const [settingsOpen, setSettingsOpen] = useState(false);

  // Sync persisted audio preferences to SoundManager on boot
  useEffect(() => {
    soundManager.setMuted(muted);
    soundManager.setVolume(volume);
  }, [muted, volume]);

  // Global Gamepad detection + Start button shortcut
  const { connectedName } = useGamepad({
    onStart: () => setSettingsOpen((prev) => !prev),
  });

  useEffect(() => {
    setGamepadName(connectedName);
  }, [connectedName, setGamepadName]);

  return (
    <div className="relative w-full h-[100dvb] overflow-hidden bg-pitch-950 select-none">
      {/* Persistent 3D Floodlit Stadium Canvas */}
      <StadiumScene />

      {/* Active Screen Overlay */}
      {screen === 'menu' && <MainMenu onOpenSettings={() => setSettingsOpen(true)} />}
      {screen === 'match' && <MatchHUD paused={settingsOpen} />}
      {screen === 'training' && <TrainingGround />}
      {screen === 'packs' && <PackWalkout />}
      {screen === 'clubhouse' && <LockerRoom />}
      {screen === 'report' && <ParentReport />}
      <SpecimenWalkout />

      {/* Halftime / Power-Shot / Training Arcade Minigame Overlay */}
      <MinigameHost />

      {/* Native <dialog> Settings & JSON Save Code Modal */}
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

export default App;
