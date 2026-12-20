import React, { useState, useMemo, useEffect, useRef } from 'react';
import { LayoutGrid, Scissors, Archive, FileText } from 'lucide-react';
import {
  DEMO_SCENARIOS,
  IRREGULAR_DEMO_SCENARIOS,
  INITIAL_REMNANTS,
  getMaterialById,
  getPlateById,
} from './data/presets.js';
import { runFullOptimization } from './engine/guillotine.js';
import { runIrregularOptimization } from './engine/irregularPacking.js';
import { runPlateSizeComparison, findDesignFlexibilityOpportunity } from './engine/advisor.js';
import {
  loadRemnants,
  saveRemnants,
  loadSavedPlanSignatures,
  savePlanSignatures,
  resetRemnants,
  buildOrderSignature,
  commitGeneratedRemnants,
} from './engine/remnants.js';
import { fetchHealth } from './services/aiClient.js';

import Header from './components/Header.jsx';
import HomeView from './components/HomeView.jsx';
import KpiStrip from './components/KpiStrip.jsx';
import OrderSidebar from './components/OrderSidebar.jsx';
import CuttingView from './components/CuttingView.jsx';
import OperatorView from './components/OperatorView.jsx';
import PurchasingView from './components/PurchasingView.jsx';
import RemnantShelfView from './components/RemnantShelfView.jsx';
import ReportView from './components/ReportView.jsx';

const TABS = [
  { id: 'cutting', label: 'Kesim Planı', icon: LayoutGrid },
  { id: 'operator', label: 'Usta Modu', icon: Scissors },
  { id: 'remnants', label: 'Artık Rafı', icon: Archive },
  { id: 'business', label: 'Maliyet & Teklif', icon: FileText },
];

function getInitialRoute() {
  try {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view') === 'app' ? 'app' : 'home';
    const rawTab = params.get('tab');
    const tab = TABS.some((t) => t.id === rawTab) ? rawTab : 'cutting';
    const sub = params.get('sub') === 'report' ? 'report' : 'purchasing';
    const mode = params.get('mode') === 'irregular' ? 'irregular' : 'guillotine';
    return { view, tab, sub, mode };
  } catch {
    return { view: 'home', tab: 'cutting', sub: 'purchasing', mode: 'guillotine' };
  }
}

function runWithViewTransition(updateFn) {
  if (
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    document.startViewTransition(() => updateFn());
  } else {
    updateFn();
  }
}

export default function App() {
  const initialRoute = getInitialRoute();
  const initialScenarios = initialRoute.mode === 'irregular' ? IRREGULAR_DEMO_SCENARIOS : DEMO_SCENARIOS;
  const defaultScenario = initialScenarios[0];
  const defaultMat = getMaterialById(defaultScenario.materialId);

  const [view, setView] = useState(initialRoute.view);
  const [cuttingMode, setCuttingMode] = useState(initialRoute.mode); // 'guillotine' | 'irregular'
  const [activeTab, setActiveTab] = useState(initialRoute.tab);
  const [businessSubTab, setBusinessSubTab] = useState(initialRoute.sub);
  const [activeScenarioId, setActiveScenarioId] = useState(defaultScenario.id);
  const [materialId, setMaterialId] = useState(defaultScenario.materialId);
  const [plateId, setPlateId] = useState(defaultScenario.plateId);

  // Start with ZERO parts & uncalculated stage; user adds parts (manually, via AI, or Demo button) then calculates
  const [parts, setParts] = useState([]);
  const [committedParts, setCommittedParts] = useState(null);
  const [calculationVersion, setCalculationVersion] = useState(0);

  const [kerfCm, setKerfCm] = useState(defaultMat.kerfCm);
  const [trimCm, setTrimCm] = useState(defaultMat.trimCm);
  const [enablePooling, setEnablePooling] = useState(true);
  const [enableRemnants, setEnableRemnants] = useState(true);
  const [remnants, setRemnants] = useState(() => loadRemnants());
  const [savedPlanSignatures, setSavedPlanSignatures] = useState(() => loadSavedPlanSignatures());
  const [selectedSheetIndex, setSelectedSheetIndex] = useState(0);
  const [health, setHealth] = useState({ ok: false, eachlabsConfigured: false, geminiConfigured: false });
  const [remnantsSavedNotice, setRemnantsSavedNotice] = useState('');
  const savedModeStateRef = useRef({ guillotine: null, irregular: null });

  useEffect(() => {
    fetchHealth().then(setHealth);
  }, []);

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (view === 'home') {
        url.searchParams.delete('view');
        url.searchParams.delete('tab');
        url.searchParams.delete('sub');
        url.searchParams.delete('mode');
      } else {
        url.searchParams.set('view', 'app');
        url.searchParams.set('tab', activeTab);
        if (cuttingMode === 'irregular') url.searchParams.set('mode', 'irregular');
        else url.searchParams.delete('mode');
        if (activeTab === 'business') {
          url.searchParams.set('sub', businessSubTab);
        } else {
          url.searchParams.delete('sub');
        }
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  }, [view, activeTab, businessSubTab, cuttingMode]);

  const material = useMemo(() => getMaterialById(materialId), [materialId]);
  const plate = useMemo(() => getPlateById(material, plateId), [material, plateId]);
  const scenarioPool = cuttingMode === 'irregular' ? IRREGULAR_DEMO_SCENARIOS : DEMO_SCENARIOS;
  const activeScenario = useMemo(
    () => scenarioPool.find((s) => s.id === activeScenarioId) || scenarioPool[0],
    [scenarioPool, activeScenarioId]
  );

  // Static live preview for Homepage so opening always demonstrates a real deterministic layout
  const homePreviewResult = useMemo(() => {
    const sc = DEMO_SCENARIOS[0];
    const mat = getMaterialById(sc.materialId);
    const pl = getPlateById(mat, sc.plateId);
    return runFullOptimization({
      parts: sc.parts,
      material: mat,
      plate: pl,
      remnants: INITIAL_REMNANTS,
      enablePooling: true,
      enableRemnants: true,
    });
  }, []);

  const activePartsForCalc = useMemo(() => committedParts || [], [committedParts]);
  const hasCalculated = Boolean(committedParts && committedParts.length > 0);
  const pendingPartCount = useMemo(() => parts.reduce((s, p) => s + (Number(p.qty) || 0), 0), [parts]);

  const draftSignature = useMemo(
    () =>
      buildOrderSignature({
        cuttingMode,
        materialId,
        plateId,
        kerfCm,
        trimCm,
        enablePooling,
        enableRemnants,
        parts,
      }),
    [cuttingMode, materialId, plateId, kerfCm, trimCm, enablePooling, enableRemnants, parts]
  );

  const orderSignature = useMemo(
    () =>
      buildOrderSignature({
        cuttingMode,
        materialId,
        plateId,
        kerfCm,
        trimCm,
        enablePooling,
        enableRemnants,
        parts: activePartsForCalc,
      }),
    [cuttingMode, materialId, plateId, kerfCm, trimCm, enablePooling, enableRemnants, activePartsForCalc]
  );

  const hasPendingChanges = hasCalculated && draftSignature !== orderSignature;

  const eligibleRemnants = useMemo(
    () => remnants.filter((r) => r.createdFromOrderSignature !== orderSignature),
    [remnants, orderSignature]
  );

  const result = useMemo(() => {
    const runner = cuttingMode === 'irregular' ? runIrregularOptimization : runFullOptimization;
    return runner({
      parts: activePartsForCalc,
      material,
      plate,
      remnants: eligibleRemnants,
      enablePooling,
      enableRemnants,
      kerfCmOverride: kerfCm,
      trimCmOverride: trimCm,
    });
  }, [cuttingMode, activePartsForCalc, material, plate, eligibleRemnants, enablePooling, enableRemnants, kerfCm, trimCm]);

  // Customer names for sidebar color dots even before calculation
  const sidebarCustomerNames = useMemo(() => {
    const set = new Set();
    for (const p of parts) set.add((p.customer || 'Genel Sipariş').trim());
    return Array.from(set);
  }, [parts]);

  const planRemnantSignature = useMemo(() => {
    const genSig = (result.active.generatedRemnants || []).map((r) => `${r.w}x${r.h}`).join(',');
    return `${orderSignature}::${genSig}`;
  }, [orderSignature, result.active.generatedRemnants]);

  const remnantsAlreadySaved = hasCalculated && savedPlanSignatures.includes(planRemnantSignature);

  const plateComparison = useMemo(
    () =>
      runPlateSizeComparison({
        parts: activePartsForCalc,
        material,
        remnants: eligibleRemnants,
        enableRemnants,
        kerfCm,
        trimCm,
      }),
    [activePartsForCalc, material, eligibleRemnants, enableRemnants, kerfCm, trimCm]
  );

  const designOpportunity = useMemo(
    () =>
      hasCalculated && cuttingMode === 'guillotine'
        ? findDesignFlexibilityOpportunity({
            parts: activePartsForCalc,
            material,
            plate,
            remnants: eligibleRemnants,
            enableRemnants,
            currentResult: result.active,
            kerfCm,
            trimCm,
          })
        : null,
    [hasCalculated, cuttingMode, activePartsForCalc, material, plate, eligibleRemnants, enableRemnants, result.active, kerfCm, trimCm]
  );

  function handleCalculate(overrideParts = null) {
    const target = overrideParts ?? parts;
    if (!target || target.length === 0) return;
    const snapshot = target.map((p) => ({ ...p }));
    runWithViewTransition(() => {
      setCommittedParts(snapshot);
      setCalculationVersion((v) => v + 1);
      setSelectedSheetIndex(0);
    });
  }

  function handleLoadDemoParts() {
    const sc = activeScenario;
    const mat = getMaterialById(sc.materialId);
    setMaterialId(sc.materialId);
    setPlateId(sc.plateId);
    setKerfCm(mat.kerfCm);
    setTrimCm(mat.trimCm);
    setParts(sc.parts.map((p) => ({ ...p })));
    setRemnantsSavedNotice('');
  }

  function handleClearParts() {
    setParts([]);
    setCommittedParts(null);
    setSelectedSheetIndex(0);
    setRemnantsSavedNotice('');
  }

  function handleChangeCuttingMode(nextMode) {
    if (nextMode === cuttingMode) return;
    // Save current mode's workspace so switching back restores the regular demo seamlessly
    savedModeStateRef.current[cuttingMode] = {
      activeScenarioId,
      materialId,
      plateId,
      kerfCm,
      trimCm,
      parts: parts.map((p) => ({ ...p })),
      committedParts: committedParts ? committedParts.map((p) => ({ ...p })) : null,
      selectedSheetIndex,
    };

    const restored = savedModeStateRef.current[nextMode];
    setCuttingMode(nextMode);
    setRemnantsSavedNotice('');

    if (restored) {
      setActiveScenarioId(restored.activeScenarioId);
      setMaterialId(restored.materialId);
      setPlateId(restored.plateId);
      setKerfCm(restored.kerfCm);
      setTrimCm(restored.trimCm);
      setParts(restored.parts);
      setCommittedParts(restored.committedParts);
      setSelectedSheetIndex(restored.selectedSheetIndex);
      if (restored.committedParts) setCalculationVersion((v) => v + 1);
      return;
    }

    const pool = nextMode === 'irregular' ? IRREGULAR_DEMO_SCENARIOS : DEMO_SCENARIOS;
    const sc = pool[0];
    const mat = getMaterialById(sc.materialId);
    setActiveScenarioId(sc.id);
    setMaterialId(sc.materialId);
    setPlateId(sc.plateId);
    setKerfCm(mat.kerfCm);
    setTrimCm(mat.trimCm);
    if (nextMode === 'irregular') {
      const snapshot = sc.parts.map((p) => ({ ...p }));
      setParts(snapshot);
      setCommittedParts(snapshot);
      setCalculationVersion((v) => v + 1);
    } else {
      setParts([]);
      setCommittedParts(null);
    }
    setSelectedSheetIndex(0);
  }

  function handleSelectScenario(scenarioId) {
    const allScenarios = [...DEMO_SCENARIOS, ...IRREGULAR_DEMO_SCENARIOS];
    const sc = allScenarios.find((s) => s.id === scenarioId);
    if (!sc) return;
    const targetMode = sc.mode === 'irregular' ? 'irregular' : 'guillotine';
    const mat = getMaterialById(sc.materialId);
    setCuttingMode(targetMode);
    setActiveScenarioId(sc.id);
    setMaterialId(sc.materialId);
    setPlateId(sc.plateId);
    setKerfCm(mat.kerfCm);
    setTrimCm(mat.trimCm);
    if (targetMode === 'irregular') {
      const snapshot = sc.parts.map((p) => ({ ...p }));
      setParts(snapshot);
      setCommittedParts(snapshot);
      setCalculationVersion((v) => v + 1);
    } else {
      setParts([]);
      setCommittedParts(null);
    }
    setSelectedSheetIndex(0);
    setRemnantsSavedNotice('');
  }

  function handleLaunchIrregularFromHome() {
    savedModeStateRef.current.guillotine = {
      activeScenarioId,
      materialId,
      plateId,
      kerfCm,
      trimCm,
      parts: parts.map((p) => ({ ...p })),
      committedParts: committedParts ? committedParts.map((p) => ({ ...p })) : null,
      selectedSheetIndex,
    };
    const sc = IRREGULAR_DEMO_SCENARIOS[0];
    const mat = getMaterialById(sc.materialId);
    setCuttingMode('irregular');
    setActiveScenarioId(sc.id);
    setMaterialId(sc.materialId);
    setPlateId(sc.plateId);
    setKerfCm(mat.kerfCm);
    setTrimCm(mat.trimCm);
    const snapshot = sc.parts.map((p) => ({ ...p }));
    setParts(snapshot);
    setCommittedParts(snapshot);
    setCalculationVersion((v) => v + 1);
    setActiveTab('cutting');
    setView('app');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleLaunchScenarioFromHome(scenarioId) {
    handleSelectScenario(scenarioId);
    setActiveTab('cutting');
    setView('app');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleSelectMaterial(newMatId) {
    const mat = getMaterialById(newMatId);
    const matchingScenario = scenarioPool.find((s) => s.materialId === mat.id);
    if (matchingScenario) setActiveScenarioId(matchingScenario.id);
    setMaterialId(mat.id);
    setPlateId(mat.defaultPlateId);
    setKerfCm(mat.kerfCm);
    setTrimCm(mat.trimCm);
    setParts((prev) => prev.map((p) => ({ ...p, grainLock: mat.grainLockDefault })));
    setCommittedParts(null);
    setSelectedSheetIndex(0);
    setRemnantsSavedNotice('');
  }

  function handleAddParts(incoming) {
    setParts((prev) => [...prev, ...incoming]);
  }

  function handleUpdatePart(partId, patch) {
    setParts((prev) => prev.map((p) => (p.id === partId ? { ...p, ...patch } : p)));
  }

  function handleDeletePart(partId) {
    setParts((prev) => {
      const next = prev.filter((p) => p.id !== partId);
      if (next.length === 0) setCommittedParts(null);
      return next;
    });
  }

  function handleApplyOpportunity(opp) {
    if (!opp) return;
    const nextParts = parts.map((p) => {
      if (p.id !== opp.partId) return p;
      if (opp.type === 'dimension') return { ...p, [opp.axis]: opp.newValueCm };
      return { ...p, grainLock: false };
    });
    setParts(nextParts);
    handleCalculate(nextParts);
  }

  function handleSaveGeneratedRemnants() {
    if (!hasCalculated) return;
    const { added, nextRemnants, nextSignatures, alreadySaved } = commitGeneratedRemnants({
      existingRemnants: remnants,
      savedPlanSignatures,
      planSignature: planRemnantSignature,
      orderSignature,
      material,
      generatedRemnants: result.active.generatedRemnants || [],
    });

    if (alreadySaved || added.length === 0) return;

    setRemnants(nextRemnants);
    saveRemnants(nextRemnants);
    setSavedPlanSignatures(nextSignatures);
    savePlanSignatures(nextSignatures);
    setRemnantsSavedNotice(`${added.length} temiz artık (${added.map((a) => a.id).join(', ')}) rafa kaydedildi.`);
    setTimeout(() => setRemnantsSavedNotice(''), 5000);
  }

  function handleDeleteRemnant(remnantId) {
    const next = remnants.filter((r) => r.id !== remnantId);
    setRemnants(next);
    saveRemnants(next);
  }

  function handleResetAll() {
    savedModeStateRef.current = { guillotine: null, irregular: null };
    const fresh = resetRemnants();
    setRemnants(fresh);
    setSavedPlanSignatures([]);
    handleClearParts();
  }

  return (
    <div className="min-h-screen bg-[#F4F8FB] text-[#0F2544]">
      <Header
        view={view}
        onChangeView={(nextView) => {
          setView(nextView);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        cuttingMode={cuttingMode}
        onChangeCuttingMode={handleChangeCuttingMode}
        materialId={materialId}
        onSelectMaterial={handleSelectMaterial}
        health={health}
        onOpenReport={() => {
          setView('app');
          setActiveTab('business');
          setBusinessSubTab('report');
        }}
        onResetAll={handleResetAll}
      />

      <div id="main-content">
        {view === 'home' ? (
          <HomeView
            previewResult={homePreviewResult}
            onEnterWorkspace={() => {
              setView('app');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            onLaunchScenario={handleLaunchScenarioFromHome}
            onLaunchIrregular={handleLaunchIrregularFromHome}
          />
        ) : (
          <>
            <KpiStrip
              result={result}
              hasCalculated={hasCalculated}
              calculationVersion={calculationVersion}
              cuttingMode={cuttingMode}
              activeScenarioId={activeScenarioId}
              onSelectScenario={handleSelectScenario}
            />

            <main className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 py-4 sm:px-6 lg:flex-row">
              <OrderSidebar
                cuttingMode={cuttingMode}
                parts={parts}
                customerNames={sidebarCustomerNames}
                material={material}
                sampleWhatsapp={activeScenario.sampleWhatsapp}
                enablePooling={enablePooling}
                onTogglePooling={setEnablePooling}
                enableRemnants={enableRemnants}
                onToggleRemnants={setEnableRemnants}
                kerfCm={kerfCm}
                onChangeKerf={setKerfCm}
                trimCm={trimCm}
                onChangeTrim={setTrimCm}
                onAddParts={handleAddParts}
                onUpdatePart={handleUpdatePart}
                onDeletePart={handleDeletePart}
                onLoadDemoParts={handleLoadDemoParts}
                onClearParts={handleClearParts}
                onCalculate={() => handleCalculate()}
                hasCalculated={hasCalculated}
                hasPendingChanges={hasPendingChanges}
              />

              <section className="min-w-0 flex-1 space-y-3.5">
                <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE7F0]">
                  <nav aria-label="Çalışma alanı sekmeleri" className="flex flex-wrap items-center gap-5">
                    {TABS.map((tab) => {
                      const Icon = tab.icon;
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`relative inline-flex items-center gap-1.5 pb-2.5 pt-1 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
                            active ? 'text-[#0F2544]' : 'text-[#627992] hover:text-[#0F2544]'
                          }`}
                        >
                          <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#00B5AD]' : ''}`} aria-hidden="true" />
                          <span>{tab.label}</span>
                          {tab.id === 'remnants' && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 font-mono-num text-[10.5px] font-semibold ${
                                active ? 'bg-[#0F2544] text-[#2EE6D6]' : 'bg-[#E7F0F7] text-[#52667D]'
                              }`}
                            >
                              {remnants.filter((r) => r.materialId === materialId).length}
                            </span>
                          )}
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-[#00B5AD]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </nav>

                  <span className="hidden pb-2 font-mono-num text-[11.5px] font-medium text-[#6B829B] xl:inline">
                    {material.name} · {plate.widthCm}×{plate.heightCm} cm
                  </span>
                </div>

                {activeTab === 'cutting' && (
                  <CuttingView
                    result={result}
                    cuttingMode={cuttingMode}
                    hasCalculated={hasCalculated}
                    pendingPartCount={pendingPartCount}
                    calculationVersion={calculationVersion}
                    designOpportunity={designOpportunity}
                    onApplyOpportunity={handleApplyOpportunity}
                    onSaveGeneratedRemnants={handleSaveGeneratedRemnants}
                    remnantsAlreadySaved={remnantsAlreadySaved}
                    onOpenOperatorForSheet={(idx) => {
                      setSelectedSheetIndex(idx);
                      setActiveTab('operator');
                    }}
                    remnantsSavedNotice={remnantsSavedNotice}
                    onLoadDemoParts={handleLoadDemoParts}
                    onCalculate={() => handleCalculate()}
                  />
                )}

                {activeTab === 'operator' && (
                  <OperatorView
                    result={result}
                    selectedSheetIndex={selectedSheetIndex}
                    onSelectSheetIndex={setSelectedSheetIndex}
                  />
                )}

                {activeTab === 'remnants' && (
                  <RemnantShelfView
                    remnants={remnants}
                    material={material}
                    result={result}
                    onSaveGeneratedRemnants={handleSaveGeneratedRemnants}
                    remnantsAlreadySaved={remnantsAlreadySaved}
                    onDeleteRemnant={handleDeleteRemnant}
                  />
                )}

                {activeTab === 'business' && (
                  <div className="space-y-4">
                    <div className="no-print inline-flex rounded-lg bg-white p-1 shadow-2xs ring-1 ring-[#D8E4EE]">
                      {[
                        { id: 'purchasing', label: 'Satın Alma & Müşteri Payı' },
                        { id: 'report', label: 'Teklif & PDF Raporu' },
                      ].map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setBusinessSubTab(sub.id)}
                          className={`rounded-md px-3.5 py-2 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
                            businessSubTab === sub.id
                              ? 'bg-[#0F2544] text-white'
                              : 'text-[#52667D] hover:text-[#0F2544]'
                          }`}
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>

                    {!hasCalculated ? (
                      <div className="rounded-xl border border-dashed border-[#BFD4E4] bg-white p-10 text-center text-[13px] text-[#52667D]">
                        Maliyet, plaka yarışı ve PDF teklif raporu kesim hesabı yapıldıktan sonra burada oluşur.
                      </div>
                    ) : businessSubTab === 'purchasing' ? (
                      <PurchasingView
                        plateComparison={plateComparison}
                        activePlateId={plate.id}
                        onSelectPlate={(newPlateId) => setPlateId(newPlateId)}
                        result={result}
                      />
                    ) : (
                      <ReportView result={result} parts={activePartsForCalc} />
                    )}
                  </div>
                )}
              </section>
            </main>
          </>
        )}
      </div>
    </div>
  );
}
