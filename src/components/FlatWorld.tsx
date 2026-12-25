import { useNavigate } from 'react-router-dom';
import { Button, Logo } from './kit';

/** Pengganti dunia 3D untuk perangkat tanpa WebGL: semua fitur tetap bisa dibuka dari peta. */
export function FlatWorld() {
  const navigate = useNavigate();
  return (
    <div className="kertas-kotak absolute inset-0 grid place-items-center overflow-y-auto p-6">
      <div className="max-w-lg text-center">
        <Logo height={40} />
        <h1 className="mt-6 font-judul text-2xl font-bold">Dunia 3D tidak bisa ditampilkan</h1>
        <p className="mt-3 text-tinta-soft">Browser atau perangkat ini tidak mendukung WebGL 2. Kamu tetap bisa mengerjakan tantangan, mengatur avatar, belanja, dan bertanding lewat halaman buku di sebelah kanan.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button tone="kapur" onClick={() => navigate('/dunia/akademi')}>Pilih materi</Button>
          <Button onClick={() => navigate('/dunia/peta')}>Buka peta 2D</Button>
        </div>
        <p className="mt-6 text-sm text-tinta-soft">Coba juga perbarui browsermu atau nyalakan akselerasi perangkat keras di pengaturannya.</p>
      </div>
    </div>
  );
}
