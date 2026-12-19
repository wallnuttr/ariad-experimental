import React from 'react';
import { DEMO_SCENARIOS, MATERIALS } from '../data/presets.js';

const COMPARISON_ROWS = [
  {
    feature: 'Çalışma ortamı',
    legacy: 'Yalnızca Windows masaüstü kurulumu',
    ariad: 'Tarayıcıdan anında açılır, kurulum gerektirmez',
  },
  {
    feature: 'Çoklu müşteri sipariş havuzu',
    legacy: 'Tek sipariş odaklı',
    ariad: 'Farklı müşterileri tek plaka havuzunda birleştirir ve maliyeti paylaştırır',
  },
  {
    feature: 'Proaktif tasarım uyarısı (2 cm kuralı)',
    legacy: 'Pasif kesim planı — yeni plaka açar',
    ariad: 'Yeni plaka açtıran küçük taşmayı kesmeden yakalar, tek tıkla uygular',
  },
  {
    feature: 'Sipariş girişi (WhatsApp, fiş, ses)',
    legacy: 'Satır satır manuel tablo doldurma',
    ariad: 'WhatsApp metni, el yazısı fiş fotoğrafı ve sesli komuttan otomatik liste',
  },
  {
    feature: 'Usta kesim sırası ve artık kaydı',
    legacy: 'Statik siyah-beyaz çıktı',
    ariad: 'Adım adım giyotin rehberi, parça QR ayıklama ve ölçü doğrulamalı artık rafı',
  },
  {
    feature: 'Depo kapasitesi, lot koruması & DXF',
    legacy: 'Sabit depo, renk tonu ve CAM uyarısı yok',
    ariad: '%70/%85 otomatik depo eritme, parti (lot) koruması, mikro-köprü ve 6-katmanlı DXF',
  },
];

export default function HomeView({ onEnterWorkspace, onLaunchScenario, previewResult }) {
  const { baseline, active, savings } = previewResult;
  const heroSheet = active.sheets.find((s) => !s.isRemnant) || active.sheets[0];

  return (
    <div className="bg-[#F7F6F2] text-[#141517]">
      {/* Opening — clear offer and next step in 3 seconds */}
      <section className="mx-auto max-w-[1200px] px-5 pb-20 pt-14 sm:px-8 sm:pt-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h1 className="text-[36px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#141517] sm:text-[50px]">
              Testereye girmeden fireyi durdur.
            </h1>
            <p className="mt-5 max-w-[48ch] text-[16px] leading-[1.6] text-[#4A4C52]">
              Mobilya, kompozit ve giyotin sac atölyeleri için deterministik 2D kesim motoru. Önce raftaki
              temiz artığı tüketir, siparişleri havuzlar ve 1–2 cm yüzünden açılan gereksiz plakayı
              kesmeden önce yakalar.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onEnterWorkspace}
                className="rounded-md bg-[#141517] px-5 py-3 text-[14px] font-medium text-white transition-colors hover:bg-[#2A2C30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F6F2]"
              >
                Kokpiti Aç
              </button>
              <button
                type="button"
                onClick={() => onLaunchScenario(DEMO_SCENARIOS[0].id)}
                className="rounded-md border border-[#D8D7D0] bg-white px-5 py-3 text-[14px] font-medium text-[#141517] transition-colors hover:border-[#141517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F6F2]"
              >
                Örnek MDFLAM Senaryosunu Gör
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-baseline gap-x-8 gap-y-3 border-t border-[#E5E4DE] pt-6">
              <div>
                <div className="font-mono-num text-[22px] font-semibold text-[#1E6B4C]">
                  {new Intl.NumberFormat('tr-TR').format(savings.netSavedTl)}&nbsp;TL
                </div>
                <div className="text-[13px] text-[#5E6066]">örnek siparişte anlık tasarruf</div>
              </div>
              <div>
                <div className="font-mono-num text-[22px] font-semibold text-[#141517]">
                  {baseline.plates} → {active.newPlatesCount} plaka
                </div>
                <div className="text-[13px] text-[#5E6066]">havuzlama ve raf artığı ile</div>
              </div>
              <div>
                <div className="font-mono-num text-[22px] font-semibold text-[#141517]">
                  {savings.savedCo2Kg}&nbsp;kg CO₂
                </div>
                <div className="text-[13px] text-[#5E6066]">önlenen gömülü karbon</div>
              </div>
            </div>
          </div>

          {/* Right: Live deterministic sheet artifact */}
          <div className="lg:col-span-6">
            <div className="rounded-lg border border-[#E2E1DB] bg-white p-5">
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <div className="text-[14px] font-medium text-[#141517]">
                  Canlı Giyotin Kesim Örneği — 18 mm MDFLAM
                </div>
                <div className="font-mono-num text-[13px] text-[#1E6B4C]">
                  Doluluk %{heroSheet ? heroSheet.utilizationPct : 85}
                </div>
              </div>

              {heroSheet && (
                <div className="cad-grid rounded-md border border-[#E5E4DE] p-4">
                  <svg
                    viewBox={`0 0 ${heroSheet.widthCm + 16} ${heroSheet.heightCm + 16}`}
                    className="mx-auto block max-h-[340px] w-full"
                    role="img"
                    aria-label="Örnek 18 mm MDFLAM giyotin kesim yerleşimi"
                  >
                    <g transform="translate(8,8)">
                      <rect
                        x={0}
                        y={0}
                        width={heroSheet.widthCm}
                        height={heroSheet.heightCm}
                        fill="#ECEBE6"
                        stroke="#141517"
                        strokeWidth={1.3}
                      />
                      {heroSheet.cleanRemnants.map((rem, i) => (
                        <rect
                          key={`h-rem-${i}`}
                          x={rem.x}
                          y={rem.y}
                          width={rem.w}
                          height={rem.h}
                          fill="#ECF6F1"
                          stroke="#1E6B4C"
                          strokeWidth={0.9}
                          strokeDasharray="3 2"
                        />
                      ))}
                      {heroSheet.placed.map((p, idx) => {
                        const fills = ['#E4EEF6', '#F5EBDD', '#E4F0EA'];
                        const strokes = ['#3B6E9C', '#B0742F', '#2F6F54'];
                        const cIdx = idx % fills.length;
                        return (
                          <g key={p.uid}>
                            <rect
                              x={p.x}
                              y={p.y}
                              width={p.placedW}
                              height={p.placedH}
                              fill={fills[cIdx]}
                              stroke={strokes[cIdx]}
                              strokeWidth={0.9}
                            />
                            {p.placedW >= 36 && p.placedH >= 24 && (
                              <text
                                x={p.x + p.placedW / 2}
                                y={p.y + p.placedH / 2}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill="#141517"
                                fontSize={5.5}
                                fontFamily="JetBrains Mono, monospace"
                              >
                                {p.placedW}×{p.placedH}
                              </text>
                            )}
                          </g>
                        );
                      })}
                      {heroSheet.cutSteps[0] && (
                        <line
                          x1={heroSheet.cutSteps[0].x1}
                          y1={heroSheet.cutSteps[0].y1}
                          x2={heroSheet.cutSteps[0].x2}
                          y2={heroSheet.cutSteps[0].y2}
                          stroke="#B8501A"
                          strokeWidth={2}
                          className="cut-line-active"
                        />
                      )}
                    </g>
                  </svg>
                </div>
              )}

              <p className="mt-3 text-[13px] text-[#5E6066]">
                Örnek veri: 3 müşteri siparişi, 3,5 mm bıçak payı ve desen yönü kilidiyle hesaplandı.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works — clean editorial layout without boxed card trios */}
      <section className="border-t border-[#E5E4DE] bg-white py-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="max-w-[52ch]">
            <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#141517] sm:text-[32px]">
              Yapay zekâ girdiyi okur, kesin matematik keser.
            </h2>
            <p className="mt-3 text-[15px] leading-[1.6] text-[#4A4C52]">
              Kesim hesabında sıfır tahmin. Her yerleştirme uçtan uca düz giyotin bıçağıyla fiziksel
              olarak kesilebilir, her ölçü kerf ve kenar tıraşlama payıyla doğrulanır.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3">
            <div>
              <h3 className="text-[16px] font-semibold text-[#141517]">WhatsApp, fiş fotoğrafı veya ses</h3>
              <p className="mt-2 text-[14px] leading-[1.6] text-[#4A4C52]">
                Usta veya satışçı tablo doldurmakla uğraşmaz. Dağınık sipariş mesajını yapıştırır ya da el
                yazısı kâğıdın fotoğrafını yükler; ölçüler saniyeler içinde listeye işlenir.
              </p>
            </div>

            <div>
              <h3 className="text-[16px] font-semibold text-[#141517]">Önce rafı yak, sonra yeni plaka aç</h3>
              <p className="mt-2 text-[14px] leading-[1.6] text-[#4A4C52]">
                Önceki kesimlerden kalan temiz parçalar ölçüm gerekmeden QR etiketiyle rafa kaydedilir.
                Yeni sipariş geldiğinde motor önce eldeki temiz artıkları tüketir.
              </p>
            </div>

            <div>
              <h3 className="text-[16px] font-semibold text-[#141517]">1–2 cm ile tam plaka kurtaran uyarı</h3>
              <p className="mt-2 text-[14px] leading-[1.6] text-[#4A4C52]">
                Son plakaya tek bir parça birkaç santim yüzünden taşıyorsa sistem kesimden önce uyarır.
                Tasarım esnekse tek tıkla uygulanır, sabit ölçüyse dokunulmaz.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Material presets — click straight into workspace */}
      <section className="border-t border-[#E5E4DE] bg-[#F7F6F2] py-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#141517] sm:text-[28px]">
            Hangi malzemeyle çalışıyorsunuz?
          </h2>
          <p className="mt-2 text-[15px] text-[#4A4C52]">
            Bir hazır senaryo seçin; kerf, tıraşlama, desen kilidi ve piyasa fiyatları otomatik yüklensin.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_SCENARIOS.map((sc) => {
              const mat = MATERIALS.find((m) => m.id === sc.materialId) || MATERIALS[0];
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onLaunchScenario(sc.id)}
                  className="group flex flex-col justify-between rounded-lg border border-[#E2E1DB] bg-white p-5 text-left transition-colors hover:border-[#141517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                >
                  <div>
                    <div className="text-[16px] font-semibold text-[#141517]">{mat.name}</div>
                    <div className="mt-1 text-[13px] text-[#5E6066]">{mat.category}</div>
                    <p className="mt-3 text-[13px] leading-[1.55] text-[#4A4C52]">{sc.description}</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#EFEFEA] pt-3 font-mono-num text-[12px] text-[#4A4C52]">
                    <span>Kerf {(mat.kerfCm * 10).toFixed(1)} mm</span>
                    <span className="font-sans font-medium text-[#141517] group-hover:text-[#B8501A]">
                      Senaryoyu Aç
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Honest comparison vs offline desktop tools */}
      <section className="border-t border-[#E5E4DE] bg-white py-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="max-w-[54ch]">
            <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#141517] sm:text-[28px]">
              Klasik masaüstü kesim programlarından farkı
            </h2>
            <p className="mt-2 text-[15px] text-[#4A4C52]">
              OptiCut ve MaxCut tek bilgisayarda pasif kesim listesi üretir.{' '}
              <span translate="no">Ariad Experimental</span> satın alma, tasarım, kesim ve artık rafını tek
              akışta birleştirir.
            </p>
          </div>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-[#D8D7D0] text-[13px] font-semibold text-[#4A4C52]">
                  <th className="py-3 pr-6">Özellik</th>
                  <th className="px-4 py-3">Masaüstü Programlar</th>
                  <th className="py-3 pl-4 text-[#141517]" translate="no">
                    Ariad Experimental
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEA]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="py-3.5 pr-6 font-medium text-[#141517]">{row.feature}</td>
                    <td className="px-4 py-3.5 text-[#5E6066]">{row.legacy}</td>
                    <td className="py-3.5 pl-4 font-medium text-[#1E6B4C]">{row.ariad}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E4DE] pt-8">
            <p className="text-[14px] text-[#4A4C52]">
              Tek bir 18 mm MDFLAM plaka ortalama 2.750 TL — ilk gün kurtarılan 1 plaka aylık yazılım
              maliyetini anında karşılar.
            </p>
            <button
              type="button"
              onClick={onEnterWorkspace}
              className="rounded-md bg-[#141517] px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#2A2C30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] focus-visible:ring-offset-2"
            >
              Çalışma Alanına Geç
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
