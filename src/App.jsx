import React, { useState, useMemo, useEffect } from 'react';
import { LayoutGrid, Scissors, Scale, Archive, FileText } from 'lucide-react';
import {
  DEMO_SCENARIOS,
  getMaterialById,
  getPlateById,
} from './data/presets.js';
import { runFullOptimization } from './engine/guillotine.js';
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
import { loadWarehouseSettings, saveWarehouseSettings, DEFAULT_WAREHOUSE_SETTINGS } from './engine/warehousePolicy.js';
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
  { id: 'purchasing', label: 'Satın Alma & Maliyet', icon: Scale },
  { id: 'remnants', label: 'Artık Rafı & QR', icon: Archive },
  { id: 'report', label: 'Teklif & Karbon', icon: FileText },
];

function getInitialRoute() {
  try {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view') === 'app' ? 'app' : 'home';
    const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'cutting';
    return { view, tab };
  } catch {
    return { view: 'home', tab: 'cutting' };
  }
}

export default function App() {
  const defaultScenario = DEMO_SCENARIOS[0];
  const defaultMat = getMaterialById(defaultScenario.materialId);
  const initialRoute = getInitialRoute();

  const [view, setView] = useState(initialRoute.view); // 'home' | 'app'
  const [activeTab, setActiveTab] = useState(initialRoute.tab);
  const [activeScenarioId, setActiveScenarioId] = useState(defaultScenario.id);
  const [materialId, setMaterialId] = useState(defaultScenario.materialId);
  const [plateId, setPlateId] = useState(defaultScenario.plateId);
  const [parts, setParts] = useState(defaultScenario.parts);
  const [kerfCm, setKerfCm] = useState(defaultMat.kerfCm);
  const [trimCm, setTrimCm] = useState(defaultMat.trimCm);
  const [enablePooling, setEnablePooling] = useState(true);
  const [enableRemnants, setEnableRemnants] = useState(true);
  const [optimizationMode, setOptimizationMode] = useState('min-plates'); // 'min-plates' | 'clean-remnant'
  const [remnants, setRemnants] = useState(() => loadRemnants());
  const [warehouseSettings, setWarehouseSettings] = useState(() => loadWarehouseSettings());
  const [savedPlanSignatures, setSavedPlanSignatures] = useState(() => loadSavedPlanSignatures());
  const [selectedSheetIndex, setSelectedSheetIndex] = useState(0);
  const [pickedUids, setPickedUids] = useState(() => new Set());
  const [health, setHealth] = useState({ ok: false, eachlabsConfigured: false, geminiConfigured: false });
  const [remnantsSavedNotice, setRemnantsSavedNotice] = useState('');
  const [emergencyNotice, setEmergencyNotice] = useState('');

  useEffect(() => {
    fetchHealth().then(setHealth);
  }, []);

  // Sync URL query params cleanly (web-design-guidelines: URL reflects state)
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (view === 'home') {
        url.searchParams.delete('view');
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('view', 'app');
        url.searchParams.set('tab', activeTab);
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors
    }
  }, [view, activeTab]);

  const material = useMemo(() => getMaterialById(materialId), [materialId]);
  const plate = useMemo(() => getPlateById(material, plateId), [material, plateId]);
  const activeScenario = useMemo(
    () => DEMO_SCENARIOS.find((s) => s.id === activeScenarioId) || DEMO_SCENARIOS[0],
    [activeScenarioId]
  );

  // Stable order signature so a cut plan never burns its own freshly-saved remnants
  const orderSignature = useMemo(
    () =>
      buildOrderSignature({
        materialId,
        plateId,
        kerfCm,
        trimCm,
        enablePooling,
        enableRemnants,
        parts,
      }),
    [materialId, plateId, kerfCm, trimCm, enablePooling, enableRemnants, parts]
  );

  const eligibleRemnants = useMemo(
    () => remnants.filter((r) => r.createdFromOrderSignature !== orderSignature),
    [remnants, orderSignature]
  );

  // Run 100% deterministic 2D Guillotine optimization
  const result = useMemo(
    () =>
      runFullOptimization({
        parts,
        material,
        plate,
        remnants: eligibleRemnants,
        enablePooling,
        enableRemnants,
        optimizationMode,
        kerfCmOverride: kerfCm,
        trimCmOverride: trimCm,
        warehouseSettings,
      }),
    [parts, material, plate, eligibleRemnants, enablePooling, enableRemnants, optimizationMode, kerfCm, trimCm, warehouseSettings]
  );

  // Unique signature for the current plan's generated remnants (prevents infinite duplicate clicks!)
  const planRemnantSignature = useMemo(() => {
    const genSig = (result.active.generatedRemnants || []).map((r) => `${r.w}x${r.h}`).join(',');
    return `${orderSignature}::${genSig}`;
  }, [orderSignature, result.active.generatedRemnants]);

  const remnantsAlreadySaved = savedPlanSignatures.includes(planRemnantSignature);

  const plateComparison = useMemo(
    () =>
      runPlateSizeComparison({
        parts,
        material,
        remnants: eligibleRemnants,
        enableRemnants,
        kerfCm,
        trimCm,
      }),
    [parts, material, eligibleRemnants, enableRemnants, kerfCm, trimCm]
  );

  const designOpportunity = useMemo(
    () =>
      findDesignFlexibilityOpportunity({
        parts,
        material,
        plate,
        remnants: eligibleRemnants,
        enableRemnants,
        currentResult: result.active,
        kerfCm,
        trimCm,
      }),
    [parts, material, plate, eligibleRemnants, enableRemnants, result.active, kerfCm, trimCm]
  );

  function handleSelectScenario(scenarioId) {
    const sc = DEMO_SCENARIOS.find((s) => s.id === scenarioId);
    if (!sc) return;
    const mat = getMaterialById(sc.materialId);
    setActiveScenarioId(sc.id);
    setMaterialId(sc.materialId);
    setPlateId(sc.plateId);
    setParts(sc.parts.map((p) => ({ ...p })));
    setKerfCm(mat.kerfCm);
    setTrimCm(mat.trimCm);
    setOptimizationMode('min-plates');
    setPickedUids(new Set());
    setSelectedSheetIndex(0);
    setRemnantsSavedNotice('');
    setEmergencyNotice('');
  }

  function handleLaunchScenarioFromHome(scenarioId) {
    handleSelectScenario(scenarioId);
    setActiveTab('cutting');
    setView('app');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleSelectMaterial(newMatId) {
    const mat = getMaterialById(newMatId);
    setMaterialId(mat.id);
    setPlateId(mat.defaultPlateId);
    setKerfCm(mat.kerfCm);
    setTrimCm(mat.trimCm);
    setParts((prev) => prev.map((p) => ({ ...p, grainLock: mat.grainLockDefault })));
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
    setParts((prev) => prev.filter((p) => p.id !== partId));
  }

  function handleApplyOpportunity(opp) {
    if (!opp) return;
    if (opp.type === 'dimension') {
      handleUpdatePart(opp.partId, { [opp.axis]: opp.newValueCm });
    } else if (opp.type === 'grain-unlock') {
      handleUpdatePart(opp.partId, { grainLock: false });
    }
  }

  function handleTogglePick(uid) {
    setPickedUids((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  }

  function handleEmergencyRecut(piece) {
    const recutId = `recut-${Date.now()}`;
    setParts((prev) => [
      {
        id: recutId,
        customer: piece.customer,
        name: `Yedek · ${piece.name}`,
        widthCm: piece.widthCm,
        heightCm: piece.heightCm,
        qty: 1,
        grainLock: piece.grainLock,
        priority: 1,
        dueDate: 'Acil Yedek · Hemen',
        stagingArea: piece.stagingArea || `Palet · ${piece.customer}`,
        surfaceGrade: piece.surfaceGrade || 'visible',
        preferredLot: piece.preferredLot || material.defaultLot,
        nextOperation: piece.nextOperation || 'Hızlı Telafi → Montaj',
      },
      ...prev,
    ]);
    setEnableRemnants(true);
    setEmergencyNotice(
      `Hasarlı parça (${piece.name} · ${piece.widthCm}×${piece.heightCm} cm) için acil yedek kesim eklendi — uyumlu raf artığı taranıyor.`
    );
    setTimeout(() => setEmergencyNotice(''), 6000);
  }

  function handleLiquidateAgedRemnant(remnant) {
    const safeW = Math.max(18, +(remnant.widthCm - 2).toFixed(1));
    const safeH = Math.max(18, +(remnant.heightCm - 2).toFixed(1));
    setParts((prev) => [
      ...prev,
      {
        id: `liq-${Date.now()}`,
        customer: 'İç Stok Eritme',
        name: `Standart İç Raf (${remnant.id})`,
        widthCm: safeW,
        heightCm: safeH,
        qty: 1,
        grainLock: false,
        priority: 3,
        dueDate: 'Stok Eritme · Bu Hafta',
        stagingArea: 'Palet S-0 · İç Stok',
        surfaceGrade: 'internal',
        preferredLot: remnant.batchLot || material.defaultLot,
        nextOperation: 'İç İskelet / Yedek Raf Deposu',
      },
    ]);
    setEnableRemnants(true);
    setActiveTab('cutting');
    setEmergencyNotice(
      `30+ günlük ${remnant.id} (${remnant.widthCm}×${remnant.heightCm} cm) artığını eritmek için iç stok kesimi plana eklendi.`
    );
    setTimeout(() => setEmergencyNotice(''), 6000);
  }

  function handleSaveGeneratedRemnants(verifiedOverrides = null) {
    const { added, nextRemnants, nextSignatures, alreadySaved } = commitGeneratedRemnants({
      existingRemnants: remnants,
      savedPlanSignatures,
      planSignature: planRemnantSignature,
      orderSignature,
      material,
      generatedRemnants: result.active.generatedRemnants || [],
      verifiedOverrides,
    });

    if (alreadySaved) return;
    if (added.length === 0) {
      setSavedPlanSignatures(nextSignatures);
      savePlanSignatures(nextSignatures);
      setRemnantsSavedNotice('Seçili artıklar hurda olarak ayrıldı; rafa yeni kayıt yapılmadı.');
      setTimeout(() => setRemnantsSavedNotice(''), 5000);
      return;
    }

    setRemnants(nextRemnants);
    saveRemnants(nextRemnants);
    setSavedPlanSignatures(nextSignatures);
    savePlanSignatures(nextSignatures);
    setRemnantsSavedNotice(
      `${added.length} doğrulanmış artık (${added.map((a) => a.id).join(', ')}) rafa kaydedildi.`
    );
    setTimeout(() => setRemnantsSavedNotice(''), 5000);
  }

  function handleDeleteRemnant(remnantId) {
    const next = remnants.filter((r) => r.id !== remnantId);
    setRemnants(next);
    saveRemnants(next);
  }

  function handleResetAll() {
    const fresh = resetRemnants();
    setRemnants(fresh);
    setWarehouseSettings({ ...DEFAULT_WAREHOUSE_SETTINGS });
    saveWarehouseSettings(DEFAULT_WAREHOUSE_SETTINGS);
    setSavedPlanSignatures([]);
    handleSelectScenario(activeScenarioId);
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#141517]">
      <Header
        view={view}
        onChangeView={(nextView) => {
          setView(nextView);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        materialId={materialId}
        onSelectMaterial={handleSelectMaterial}
        health={health}
        onOpenReport={() => {
          setView('app');
          setActiveTab('report');
        }}
        onResetAll={handleResetAll}
      />

      <div id="main-content">
        {view === 'home' ? (
          <HomeView
            previewResult={result}
            onEnterWorkspace={() => {
              setView('app');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            onLaunchScenario={handleLaunchScenarioFromHome}
          />
        ) : (
          <>
            <KpiStrip
              result={result}
              activeScenarioId={activeScenarioId}
              onSelectScenario={handleSelectScenario}
              onOpenRemnantsTab={() => setActiveTab('remnants')}
            />

            <main className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row">
              <OrderSidebar
                parts={parts}
                customerNames={result.customerNames}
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
              />

              <section className="min-w-0 flex-1 space-y-4">
                <nav
                  aria-label="Çalışma alanı sekmeleri"
                  className="no-print flex flex-wrap items-center gap-1 border-b border-[#E2E1DB] pb-2"
                >
                  {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
                          active
                            ? 'bg-[#141517] text-white'
                            : 'text-[#4A4C52] hover:bg-white hover:text-[#141517]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tab.label}</span>
                        {tab.id === 'remnants' && (
                          <span className="font-mono-num text-[11px] opacity-75">
                            ({remnants.filter((r) => r.materialId === materialId).length})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>

                {activeTab === 'cutting' && (
                  <CuttingView
                    result={result}
                    designOpportunity={designOpportunity}
                    onApplyOpportunity={handleApplyOpportunity}
                    onSaveGeneratedRemnants={handleSaveGeneratedRemnants}
                    remnantsAlreadySaved={remnantsAlreadySaved}
                    onOpenOperatorForSheet={(idx) => {
                      setSelectedSheetIndex(idx);
                      setActiveTab('operator');
                    }}
                    remnantsSavedNotice={remnantsSavedNotice}
                    emergencyNotice={emergencyNotice}
                    optimizationMode={optimizationMode}
                    onChangeOptimizationMode={setOptimizationMode}
                    pickedUids={pickedUids}
                    onTogglePick={handleTogglePick}
                    onEmergencyRecut={handleEmergencyRecut}
                  />
                )}

                {activeTab === 'operator' && (
                  <OperatorView
                    result={result}
                    selectedSheetIndex={selectedSheetIndex}
                    onSelectSheetIndex={setSelectedSheetIndex}
                    pickedUids={pickedUids}
                    onTogglePick={handleTogglePick}
                    onEmergencyRecut={handleEmergencyRecut}
                  />
                )}

                {activeTab === 'purchasing' && (
                  <PurchasingView
                    plateComparison={plateComparison}
                    activePlateId={plate.id}
                    onSelectPlate={(newPlateId) => setPlateId(newPlateId)}
                    result={result}
                  />
                )}

                {activeTab === 'remnants' && (
                  <RemnantShelfView
                    remnants={remnants}
                    material={material}
                    result={result}
                    warehouseSettings={warehouseSettings}
                    onChangeWarehouseSettings={(next) => {
                      setWarehouseSettings(next);
                      saveWarehouseSettings(next);
                    }}
                    onSaveGeneratedRemnants={handleSaveGeneratedRemnants}
                    remnantsAlreadySaved={remnantsAlreadySaved}
                    onDeleteRemnant={handleDeleteRemnant}
                    onLiquidateAgedRemnant={handleLiquidateAgedRemnant}
                  />
                )}

                {activeTab === 'report' && <ReportView result={result} parts={parts} />}
              </section>
            </main>
          </>
        )}
      </div>
    </div>
  );
}
