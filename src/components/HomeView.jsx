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
    ariad: 'Adım adım animasyonlu giyotin rehberi, sesli okuma ve sıfır-ölçüm QR rafı',
  },
];

export default function HomeView({ onEnterWorkspace, onLaunchScenario, onLaunchIrregular, previewResult }) {
  const { baseline, active, savings } = previewResult;
  const heroSheet = active.sheets.find((s) => !s.isRemnant) || active.sheets[0];

  return (
    <div className="bg-[#F4F8FB] text-[#0F2544]">
      {/* Opening — Canva-matching deep navy + crisp turquoise hero */}
      <section className="hero-navy-mesh text-white">
        <div className="mx-auto max-w-[1200px] px-5 pb-20 pt-14 sm:px-8 sm:pt-22">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#2EE6D6]/30 bg-white/8 px-3.5 py-1 font-mono-num text-[12px] font-medium text-[#2EE6D6]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2EE6D6]" aria-hidden="true" />
                Deterministik 2D Giyotin &amp; Dijital Artık Rafı
              </div>
              <h1 className="mt-5 text-[36px] font-extrabold leading-[1.06] tracking-[-0.03em] text-white sm:text-[52px]">
                Testereye girmeden{' '}
                <span className="text-[#2EE6D6]">fireyi durdur.</span>
              </h1>
              <p className="mt-5 max-w-[48ch] text-[16px] leading-[1.65] text-[#C8D9EC]">
                Mobilya, kompozit ve giyotin sac atölyeleri için deterministik 2D kesim motoru. Önce raftaki
                temiz artığı tüketir, siparişleri havuzlar ve 1–2 cm yüzünden açılan gereksiz plakayı
                kesmeden önce yakalar.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onEnterWorkspace}
                  className="min-h-[46px] rounded-lg bg-[#00B5AD] px-6 py-3 text-[14px] font-bold text-[#07202D] shadow-sm transition-colors hover:bg-[#2EE6D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F2544]"
                >
                  Kokpiti Aç
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchScenario(DEMO_SCENARIOS[0].id)}
                  className="min-h-[46px] rounded-lg border border-white/25 bg-white/8 px-5 py-3 text-[14px] font-semibold text-white transition-colors hover:border-[#2EE6D6] hover:bg-white/14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F2544]"
                >
                  Örnek MDFLAM Senaryosunu Gör
                </button>
              </div>

              <div className="mt-9 flex flex-wrap items-baseline gap-x-8 gap-y-4 border-t border-white/15 pt-6">
                <div>
                  <div className="font-mono-num text-[24px] font-bold text-[#2EE6D6]">
                    {new Intl.NumberFormat('tr-TR').format(savings.netSavedTl)}&nbsp;TL
                  </div>
                  <div className="text-[12px] text-[#B0C6DF]">örnek siparişte anlık tasarruf</div>
                </div>
                <div>
                  <div className="font-mono-num text-[24px] font-bold text-white">
                    {baseline.plates} → {active.newPlatesCount} plaka
                  </div>
                  <div className="text-[12px] text-[#B0C6DF]">havuzlama ve raf artığı ile</div>
                </div>
                <div>
                  <div className="font-mono-num text-[24px] font-bold text-white">
                    %{active.trueScrapPct.toFixed(1)}
                  </div>
                  <div className="text-[12px] text-[#B0C6DF]">net hurda (klasik %{baseline.wastePct.toFixed(1)})</div>
                </div>
              </div>
            </div>

            {/* Right: Live deterministic sheet artifact */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-white text-[#0F2544] shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#E6EFF6] bg-[#F7FBFE] px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#00B5AD]" aria-hidden="true" />
                    <span className="text-[13px] font-bold text-[#0F2544]">
                      Canlı Giyotin Kesim Örneği — 18 mm MDFLAM
                    </span>
                  </div>
                  <span className="rounded-full bg-[#E7F8F7] px-2.5 py-0.5 font-mono-num text-[12px] font-bold text-[#0B7A75]">
                    Doluluk %{heroSheet ? heroSheet.utilizationPct : 85}
                  </span>
                </div>

                <div className="p-5">

                {heroSheet && (
                  <div className="cad-grid rounded-lg border border-[#D8E4EE] p-4">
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
                          fill="#EAF1F7"
                          stroke="#0F2544"
                          strokeWidth={1.4}
                        />
                        {heroSheet.cleanRemnants.map((rem, i) => (
                          <rect
                            key={`h-rem-${i}`}
                            x={rem.x}
                            y={rem.y}
                            width={rem.w}
                            height={rem.h}
                            fill="#E7F8F7"
                            stroke="#00B5AD"
                            strokeWidth={1.1}
                            strokeDasharray="3 2"
                          />
                        ))}
                        {heroSheet.placed.map((p, idx) => {
                          const fills = ['#DCEEFF', '#DDF6F4', '#E5E9FA'];
                          const strokes = ['#1D6FD6', '#0B7A75', '#4F5BD5'];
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
                                strokeWidth={0.95}
                              />
                              {p.placedW >= 36 && p.placedH >= 24 && (
                                <text
                                  x={p.x + p.placedW / 2}
                                  y={p.y + p.placedH / 2}
                                  textAnchor="middle"
                                  dominantBaseline="central"
                                  fill="#0F2544"
                                  fontSize={5.5}
                                  fontFamily="JetBrains Mono, monospace"
                                  fontWeight="600"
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
                            stroke="#E06D1F"
                            strokeWidth={2.2}
                            className="cut-line-active"
                          />
                        )}
                      </g>
                    </svg>
                  </div>
                )}

                <p className="mt-3 text-[12px] text-[#52667D]">
                  Örnek veri: 3 müşteri siparişi, 3,5 mm bıçak payı ve desen yönü kilidiyle hesaplandı.
                </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works — clean editorial layout */}
      <section className="border-b border-[#D8E4EE] bg-white py-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="max-w-[54ch]">
            <div className="font-mono-num text-[12px] font-bold uppercase tracking-wider text-[#0B7A75]">
              Nasıl Çalışır
            </div>
            <h2 className="mt-2 text-[26px] font-bold tracking-[-0.02em] text-[#0F2544] sm:text-[34px]">
              Yapay zekâ girdiyi okur, kesin matematik keser.
            </h2>
            <p className="mt-3 text-[15px] leading-[1.65] text-[#4A6078]">
              Kesim hesabında sıfır tahmin. Her yerleştirme uçtan uca düz giyotin bıçağıyla fiziksel
              olarak kesilebilir, her ölçü kerf ve kenar tıraşlama payıyla doğrulanır.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                num: '01',
                title: 'WhatsApp, fiş fotoğrafı veya ses',
                body: 'Usta veya satışçı tablo doldurmakla uğraşmaz. Dağınık sipariş mesajını yapıştırır ya da el yazısı kâğıdın fotoğrafını yükler; ölçüler saniyeler içinde listeye işlenir.',
              },
              {
                num: '02',
                title: 'Önce rafı yak, sonra yeni plaka aç',
                body: 'Önceki kesimlerden kalan temiz parçalar ölçüm gerekmeden QR etiketiyle rafa kaydedilir. Yeni sipariş geldiğinde motor önce eldeki temiz artıkları tüketir.',
              },
              {
                num: '03',
                title: '1–2 cm ile tam plaka kurtaran uyarı',
                body: 'Son plakaya tek bir parça birkaç santim yüzünden taşıyorsa sistem kesimden önce uyarır. Tasarım esnekse tek tıkla uygulanır, sabit ölçüyse dokunulmaz.',
              },
            ].map((step) => (
              <div key={step.num} className="rounded-xl border border-[#D8E4EE] bg-[#F7FBFE] p-6">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E7F8F7] font-mono-num text-[13px] font-bold text-[#0B7A75]">
                  {step.num}
                </span>
                <h3 className="mt-4 text-[16px] font-bold text-[#0F2544]">{step.title}</h3>
                <p className="mt-2 text-[14px] leading-[1.6] text-[#4A6078]">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Material presets — click straight into workspace */}
      <section className="bg-[#F4F8FB] py-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#0F2544] sm:text-[30px]">
            Hangi malzemeyle çalışıyorsunuz?
          </h2>
          <p className="mt-2 text-[15px] text-[#4A6078]">
            Bir hazır senaryo seçin; kerf, tıraşlama, desen kilidi ve piyasa fiyatları otomatik yüklensin.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {DEMO_SCENARIOS.map((sc) => {
              const mat = MATERIALS.find((m) => m.id === sc.materialId) || MATERIALS[0];
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onLaunchScenario(sc.id)}
                  className="group flex flex-col justify-between rounded-xl border border-[#D8E4EE] bg-white p-6 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#00B5AD] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                >
                  <div>
                    <div className="text-[17px] font-bold text-[#0F2544]">{mat.name}</div>
                    <div className="mt-1 text-[13px] font-medium text-[#0B7A75]">{mat.category}</div>
                    <p className="mt-3 text-[13px] leading-[1.6] text-[#4A6078]">{sc.description}</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#E6EFF6] pt-3.5 font-mono-num text-[12px] text-[#52667D]">
                    <span>Kerf {(mat.kerfCm * 10).toFixed(1)} mm</span>
                    <span className="font-sans font-semibold text-[#0F2544] group-hover:text-[#0B7A75]">
                      Senaryoyu Aç →
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {onLaunchIrregular && (
            <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-[#B4E6E2] bg-gradient-to-r from-[#0F2544] via-[#133158] to-[#0E3A4D] p-6 text-white shadow-sm sm:flex-row sm:items-center">
              <div className="max-w-[66ch]">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#2EE6D6]/35 bg-white/10 px-3 py-0.5 font-mono-num text-[11px] font-semibold text-[#7CF3E8]">
                  Ayrı İhtimal Planı · Düzensiz Şekil (CNC &amp; Lazer)
                </div>
                <h3 className="mt-2.5 text-[18px] font-bold tracking-[-0.015em] text-white">
                  Parçalar dikdörtgen değil de yamuk veya düzensiz şekilli olsaydı?
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#C8D9EC]">
                  Yamuk, L-köşe, kemerli, U-çentikli ve S-dalga parçaları NFP + BLF + sürekli sıkıştırma motoruyla
                  birbirine kenetleyerek klasik kutu yerleşimine göre ekstra plaka tasarrufu sağlar. 3 ürün grubunda da
                  ayrı mod olarak çalışır.
                </p>
              </div>
              <button
                type="button"
                onClick={onLaunchIrregular}
                className="min-h-[44px] shrink-0 rounded-lg bg-[#00B5AD] px-5 py-2.5 text-[13.5px] font-bold text-[#07202D] shadow-xs transition-colors hover:bg-[#2EE6D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F2544]"
              >
                Düzensiz Şekil Modunu Aç →
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Honest comparison vs offline desktop tools */}
      <section className="border-t border-[#D8E4EE] bg-white py-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="max-w-[54ch]">
            <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#0F2544] sm:text-[30px]">
              Klasik masaüstü kesim programlarından farkı
            </h2>
            <p className="mt-2 text-[15px] text-[#4A6078]">
              OptiCut ve MaxCut tek bilgisayarda pasif kesim listesi üretir.{' '}
              <span translate="no" className="font-semibold text-[#0F2544]">Ariad Experimental</span> satın alma, tasarım, kesim ve artık rafını tek
              akışta birleştirir.
            </p>
          </div>

          <div className="mt-8 overflow-x-auto rounded-xl border border-[#D8E4EE]">
            <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-[#D8E4EE] bg-[#F4F8FB] text-[12px] font-bold uppercase tracking-wider text-[#52667D]">
                  <th className="px-5 py-3.5">Özellik</th>
                  <th className="px-5 py-3.5">Masaüstü Programlar</th>
                  <th className="bg-[#E7F8F7]/70 px-5 py-3.5 text-[#0B7A75]" translate="no">
                    Ariad Experimental
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EFF6]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-5 py-4 font-semibold text-[#0F2544]">{row.feature}</td>
                    <td className="px-5 py-4 text-[#52667D]">{row.legacy}</td>
                    <td className="bg-[#E7F8F7]/35 px-5 py-4 font-semibold text-[#0B7A75]">{row.ariad}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#0F2544] px-6 py-6 text-white">
            <p className="text-[14px] text-[#D2E2F2]">
              Tek bir 18 mm MDFLAM plaka ortalama <strong className="text-[#2EE6D6]">2.750 TL</strong> — ilk gün kurtarılan 1 plaka aylık yazılım
              maliyetini anında karşılar.
            </p>
            <button
              type="button"
              onClick={onEnterWorkspace}
              className="min-h-[44px] rounded-lg bg-[#00B5AD] px-5 py-2.5 text-[14px] font-bold text-[#07202D] transition-colors hover:bg-[#2EE6D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE6D6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F2544]"
            >
              Çalışma Alanına Geç
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
