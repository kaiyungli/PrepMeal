'use client';
import { useAuth } from '@/hooks/useAuth';
import { useGeneratePreferences } from '@/hooks/useGeneratePreferences';
import { useGeneratePageController } from '@/features/generate';
import { useHomeGenerateEntry } from '@/features/generate/hooks/useHomeGenerateEntry';
import { getDefaultPlanName } from '@/features/generate/mappers/normalizePlanForSave';

import SEO from '@/components/seo/SEO';
import GenerateIntro, { GenerateExample } from '@/components/generate/GenerateIntro';
import Header from '@/components/layout/Header';
import { useHeaderController } from '@/features/layout/hooks/useHeaderController';
import Footer from '@/components/layout/Footer';

import GenerateSettings from '@/components/generate/GenerateSettings';
import GenerateActions from '@/components/generate/GenerateActions';
import GenerateResults from '@/components/generate/GenerateResults';
import RecipeDetailModal from '@/components/RecipeDetailModal';
import ShoppingListModal from '@/components/ShoppingListModal';
import Toast, { useToast } from '@/components/ui/Toast';

import { UI } from '@/styles/ui';
import { perfLog, createPerfTraceId } from '@/utils/perf';
import { useEffect, useState } from 'react';

export default function GeneratePage() {
  const { user, loading } = useAuth();
  const headerCtrl = useHeaderController();
  return (
    <>
      <SEO title="一週晚餐餐單生成器" description="按3、5或7日及用餐人數安排晚餐，鎖定喜歡的菜式、替換其他菜，再整理買餸材料。毋須登入即可查看購物清單，登入後可保存餐單。" canonical="https://eatwhathk.com/generate" />
      <Header {...headerCtrl} />
      <main className="min-h-screen bg-[#F8F3E8]">
        <div className="max-w-[1400px] mx-auto px-6 pt-6 pb-10 space-y-4">
          <GenerateIntro />
          {loading ? <p role="status" className="text-sm text-[#3A2010]">確認登入狀態，準備餐單工具…</p> :
            <GenerateWorkspace key={user?.id || 'guest'} isAuthenticated={!!user} />}
          <GenerateExample />
        </div>
      </main>
      <Footer />
    </>
  );
}

function GenerateWorkspace({ isAuthenticated }) {
  const [traceId] = useState(() => createPerfTraceId('generate_page'));
  const preferences = useGeneratePreferences();
  const { toast, showToast } = useToast();
  const ctrl = useGeneratePageController({ preferences, traceId: traceId, showToast });
  const homeEntry = useHomeGenerateEntry({
    ready: ctrl.draft.ready, conflict: ctrl.draft.conflict, loading: ctrl.loadingRecipes,
    error: ctrl.recipesError, hasRecipes: ctrl.hasRecipes || ctrl.hasRestrictedSlots, preferences,
    generate: ctrl.handleGenerate, clear: () => { ctrl.handleClearPlan(); ctrl.draft.setPlanName(''); },
  });
  const [isSaveDialogOpen, setSaveDialogOpen] = useState(false);
  const { planName, setPlanName } = ctrl.draft;
  const [defaultPlanName, setDefaultPlanName] = useState('');
  const openSaveDialog = () => {
    setDefaultPlanName(getDefaultPlanName(preferences.servings, preferences.daysPerWeek));
    setSaveDialogOpen(true);
  };
  const submitSave = async (event) => {
    event.preventDefault();
    if (ctrl.planBlocked || planName.trim().length > 100 || ctrl.isSaving) return;
    setSaveDialogOpen(false);
    await ctrl.handleSave(planName);
  };
  
  // Log page mount (effect fires, so duration is 0)
  useEffect(() => {
    perfLog({
      traceId: traceId,
      event: 'generate_page_mount',
      stage: 'page_mount',
      label: 'generate.page.mount',
      duration: 0,
      meta: { page: '/generate' }
    });
  }, [traceId]);
  
  const {
    preferences: prefs,
    daysPerWeek,
    effectiveDishesPerDay,
    allRecipes,
    loadingRecipes,
    filteredRecipes,
    weeklyPlan,
    lockedSlots,
    isFilterExpanded,
    handleToggleFilterExpanded,
    hasRecipes,
    selectedCount,
    selectedRecipe,
    modalLoading,
    showShoppingList,
    shoppingListView,
    shoppingListError,
    isShoppingListLoading,
    saveNotice,
    isSaving,
    handleGenerate,
    handleOpenShoppingList,
    handleReplaceRecipe,
    handleClearAll,
    handleRecipeClick,
    handleCloseRecipe,
    handleCloseShoppingList,
    handleCopyShoppingList,
    lockSlot,
    unlockSlot,
    removeRecipe,
    
    handleAddRandomRecipe,
  } = ctrl;
  
  const [filterRequest, setFilterRequest] = useState(0);
  const adjustFilters = () => {
    if (!isFilterExpanded) handleToggleFilterExpanded();
    setFilterRequest(value => value + 1);
  };
  const confirmReset = () => {
    if (!window.confirm('重設所有設定？目前餐單、鎖定菜式、購物進度、飲食限制及其他偏好都會清除，人數及日數會回復預設值。已保存的餐單不受影響。')) return;
    handleClearAll();
    prefs.resetPlanningSettings();
    ctrl.draft.setPlanName('');
    ctrl.draft.clearNotices();
  };
  const confirmClear = () => {
    if (!window.confirm('清空目前餐單、鎖定菜式及購物進度？飲食限制及其他偏好會保留，已保存的餐單不受影響。')) return;
    ctrl.handleClearPlan();
    ctrl.draft.clearNotices();
  };

  return (
    <>
          <div role="status" className="text-sm text-[#3A2010]">
            {ctrl.draft.ready ? ctrl.draft.message : '正在讀取草稿…'}
            {ctrl.draft.notices.map(note => <p key={note}>{note}</p>)}
          </div>
          {ctrl.draft.conflict && <div className="flex gap-3">
            <button type="button" className={UI.buttonGhost} onClick={() => ctrl.draft.resolveConflict(false)}>載入另一分頁草稿</button>
            <button type="button" className={UI.buttonGhost} onClick={() => ctrl.draft.resolveConflict(true)}>保留此頁草稿</button>
          </div>}
          {ctrl.recipesError && <div role="alert" className="rounded-xl bg-white border border-red-300 p-4">
            <p>{ctrl.recipesError}</p>
            <button type="button" className={UI.buttonGhost} onClick={ctrl.retryRecipes} disabled={loadingRecipes}>重新載入食譜</button>
          </div>}
          {homeEntry.pending && <div className="rounded-xl border border-[#DDD0B0] bg-white p-4 text-[#3A2010]" role="region" aria-label="首頁生成設定">
            {homeEntry.pending.intent === 'preferences' ? <p>你已有草稿。要套用首頁人數及日數（{homeEntry.pending.servings} 人・{homeEntry.pending.days} 日）嗎？現有菜式及口味偏好會保留，不會自動生成新餐單。</p> : <p>你已有草稿。要改用首頁設定（{homeEntry.pending.servings} 人・{homeEntry.pending.days} 日，一肉一菜）生成新餐單嗎？這會保留素食及排除設定，並取代此瀏覽器目前嘅草稿，已保存嘅餐單不受影響。</p>}
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" className={UI.buttonPrimary} disabled={!ctrl.draft.ready || ctrl.draft.conflict || loadingRecipes || !!ctrl.recipesError} onClick={homeEntry.accept}>{homeEntry.pending.intent === 'preferences' ? '套用人數及日數' : '套用設定並生成新餐單'}</button>
              <button type="button" className={UI.buttonGhost} onClick={homeEntry.dismiss}>保留現有草稿</button>
            </div>
          </div>}
          <fieldset disabled={!ctrl.draft.ready || ctrl.draft.conflict} className="space-y-4 min-w-0">
          <GenerateSettings
            preferencesOpenRequest={homeEntry.preferencesOpenRequest}
            filterRequest={filterRequest}
            hasRecipes={hasRecipes}
            daysPerWeek={prefs.daysPerWeek}
            setDaysPerWeek={prefs.setDaysPerWeek}
            dailyComposition={prefs.dailyComposition}
            setDailyComposition={prefs.setDailyComposition}
            allowCompleteMeal={prefs.allowCompleteMeal}
            setAllowCompleteMeal={prefs.setAllowCompleteMeal}
            servings={prefs.servings}
            setServings={prefs.setServings}
            budget={prefs.budget}
            setBudget={prefs.setBudget}
            filters={prefs.filters}
            exclusions={prefs.exclusions}
            toggleExclusion={prefs.toggleExclusion}
            setFilters={prefs.setFilters}
            onClearAll={confirmReset}
            isFilterExpanded={isFilterExpanded}
            handleToggleFilterExpanded={handleToggleFilterExpanded}
          />

          {ctrl.hasRestrictedSlots && <p role="status" className="text-sm text-[#66594B]">
            已隱藏不符合飲食限制的菜式。{hasRecipes ? '目前只剩部分菜式。' : '目前沒有可用的菜式。'}
            {filteredRecipes.length > 0 && '請重新生成餐單。'}
          </p>}
          <GenerateActions
            isAuthenticated={isAuthenticated}
            recipesError={ctrl.recipesError}
            isSaving={isSaving}
            isLoadingRecipes={loadingRecipes}
            availableRecipeCount={allRecipes.length}
            filteredRecipeCount={filteredRecipes.length}
            availabilityWarnings={ctrl.availabilityWarnings}
            selectedCount={selectedCount}
            hasRecipes={hasRecipes}
            onClear={confirmClear}
            hasRestrictedSlots={ctrl.hasRestrictedSlots}
            planBlocked={ctrl.planBlocked}
            missingMainDays={ctrl.missingMainDays}
            onAdjustFilters={adjustFilters}
            onShoppingList={handleOpenShoppingList}
            onGenerate={handleGenerate}
            onSave={openSaveDialog}
          />

          <GenerateResults
            traceId={traceId}
            weeklyPlan={weeklyPlan}
            lockedSlots={lockedSlots}
            daysPerWeek={daysPerWeek}
            dishesPerDay={effectiveDishesPerDay}
            dailyComposition={prefs.dailyComposition}
            filteredRecipes={filteredRecipes}
            onLock={lockSlot}
            onUnlock={unlockSlot}
            onRemove={removeRecipe}
            onReplace={handleReplaceRecipe}
            onAddRandom={handleAddRandomRecipe}
            onRecipeClick={handleRecipeClick}
          />
          </fieldset>
        {isSaveDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSaveDialogOpen(false); }}>
            <form role="dialog" aria-modal="true" aria-labelledby="save-plan-title" onSubmit={submitSave} onKeyDown={(event) => { if (event.key === 'Escape') setSaveDialogOpen(false); }} className="w-full max-w-md rounded-xl border border-[#DDD0B0] bg-white p-6 shadow-xl">
              <h2 id="save-plan-title" className="mb-4 text-lg font-bold text-[#3A2010]">保存餐單</h2>
              <label htmlFor="save-plan-name" className="mb-2 block text-sm font-semibold text-[#3A2010]">餐單名稱</label>
              <input id="save-plan-name" autoFocus maxLength={100} placeholder={defaultPlanName} value={planName} onChange={(event) => setPlanName(event.target.value)} className="w-full rounded-lg border border-[#DDD0B0] p-3 text-[#3A2010]" />
              <p className="mt-2 text-xs text-[#66594B]">留空即使用預設名稱；亦可直接輸入新名稱。</p>
              <div className="mt-6 flex justify-end gap-3">
                <button type="button" className={UI.buttonGhost} onClick={() => setSaveDialogOpen(false)}>取消</button>
                <button type="submit" className={UI.buttonPrimary} disabled={isSaving}>保存餐單</button>
              </div>
            </form>
          </div>
        )}

        <ShoppingListModal 
          isOpen={showShoppingList} 
          progress={ctrl.draft.shoppingProgress}
          progressStatus={ctrl.draft.message}
          onProgressChange={ctrl.draft.setShoppingProgress}
          progressDisabled={!ctrl.draft.ready || ctrl.draft.conflict}
          onClose={handleCloseShoppingList}
          shoppingListView={shoppingListView}
          loading={isShoppingListLoading}
          error={shoppingListError}
          onRetry={handleOpenShoppingList}
          onCopy={handleCopyShoppingList}
        />

        <RecipeDetailModal 
          isOpen={!!selectedRecipe} 
          onClose={handleCloseRecipe}
          recipe={selectedRecipe}
          loading={modalLoading}
        />

        {toast && <Toast toast={toast} />}
        
        {saveNotice && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
            <div className={UI.notice}>
              <span className="text-[var(--color-primary)]">✓</span>
              <span className="font-medium text-[var(--color-text-primary)]">{saveNotice}</span>
            </div>
          </div>
        )}
    </>
  );
}
