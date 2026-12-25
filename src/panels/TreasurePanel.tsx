import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChallengeView } from '@/components/ChallengeView';
import { Button, Problem } from '@/components/kit';
import { openChest } from '@/game/dig';
import { useWorld } from '@/game/live';
import { useChallenge } from '@/stores/challenge';

/** Soal pembuka peti harta. Dibuka otomatis setelah menggali di titik yang tepat. */
export default function TreasurePanel() {
  // Disimpan di state supaya layar hasil tetap tampil setelah sesinya selesai.
  const [session] = useState(() => useChallenge.getState().treasure);
  const navigate = useNavigate();
  useEffect(
    () => () =>
      void setTimeout(() => {
        // Ditinggalkan tanpa berhasil: peti terkubur lagi.
        if (!window.location.hash.startsWith('#/dunia/harta') && !useWorld.getState().chest?.open) useWorld.setState({ chest: null });
      }),
    [],
  );
  if (!session) {
    return (
      <Problem title="Belum ada peti yang ditemukan" action={<Button tone="kapur" onClick={() => navigate('/dunia/harian')}>Lihat petunjuk harta</Button>}>
        Hitung koordinatnya, jalan ke titik itu, lalu tekan Gali.
      </Problem>
    );
  }
  return (
    <ChallengeView
      key={session.id}
      session={session}
      title="Peti harta"
      onResult={(r) => {
        useChallenge.setState({ treasure: null });
        if (r.correct > 0) openChest();
      }}
      actions={(r) => (
        <>
          <Button tone="kapur" size="lg" onClick={() => navigate('/dunia')}>Kembali ke pulau</Button>
          {r.correct > 0 && <Button size="lg" onClick={() => navigate('/dunia/harian')}>Petunjuk berikutnya</Button>}
        </>
      )}
    />
  );
}
