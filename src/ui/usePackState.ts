// 녹음 묶음 받기 상태를 화면에서 쓰는 훅(5.1차)
import { useEffect, useState } from 'react';
import { Voice, type PackState } from '../audio/voice';

export function usePackState() {
  const [s, setS] = useState<PackState>(Voice.packState);
  useEffect(() => Voice.onPacks(setS), []);
  return s;
}
