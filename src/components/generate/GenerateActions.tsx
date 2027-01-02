import { UI } from '@/styles/ui';
// Generate page action buttons component

interface GenerateActionsProps {
  isAuthenticated?: boolean;
  recipesError?: string | null;
  isSaving: boolean;
  isLoadingRecipes: boolean;
  availableRecipeCount: number;
  filteredRecipeCount: number;
  availabilityWarnings?: string[];
  selectedCount: number;
  hasRecipes: boolean;
  planBlocked?: boolean;
  missingMainDays?: number[];
  hasRestrictedSlots?: boolean;
  onAdjustFilters?: () => void;
  onClear: () => void;
  onShoppingList: () => void;
  onGenerate: () => void;
  onSave: () => void;
}

export default function GenerateActions({ 
  isAuthenticated = false,
  recipesError,
  isSaving,
  isLoadingRecipes,
  availableRecipeCount,
  filteredRecipeCount,
  availabilityWarnings = [],
  selectedCount,
  hasRecipes,
  planBlocked = false,
  missingMainDays = [],
  hasRestrictedSlots = false,
  onAdjustFilters,
  onClear,
  onShoppingList,
  onGenerate,
  onSave
}: GenerateActionsProps) {
  const actionButton = 'min-h-11 min-w-0 rounded-xl px-2 py-2.5 text-sm font-semibold whitespace-nowrap touch-manipulation transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9B6035] disabled:opacity-50 disabled:cursor-not-allowed';
  const secondaryButton = actionButton + ' border border-[#DDD0B0] bg-[#FAF5E9] text-[#765C42] enabled:hover:bg-[#F1E7D3]';
  const primaryButton = actionButton + " bg-[#9B6035] text-white enabled:hover:bg-[#84502D]";
  const cannotGenerate = isLoadingRecipes || filteredRecipeCount === 0;

  const noMatches = !isLoadingRecipes && !recipesError && availableRecipeCount > 0 && filteredRecipeCount === 0;
  const blocked = planBlocked || isLoadingRecipes || !!recipesError;

  return (
    <div className="bg-white rounded-xl border border-[#DDD0B0] px-4 py-4 flex flex-wrap justify-between items-center gap-3">
      <div className='flex flex-wrap gap-x-2 gap-y-1 items-center'>
        <span className='text-sm font-semibold text-[#3A2010]'>
          已選擇 {selectedCount} 餐
        </span>
        {!isAuthenticated && !blocked && <span className="text-xs text-[#765C42]">可預覽購物清單；登入後可保存餐單</span>}
        {(hasRecipes || hasRestrictedSlots) && (
          <button
            onClick={onClear}
            onTouchStart={() => {}}
            className={UI.buttonGhost}
          >
            清空餐單
          </button>
        )}
      </div>
      <div className='grid grid-cols-3 gap-2 w-full sm:w-auto sm:min-w-80'>
        <button
          onClick={onShoppingList}
            onTouchStart={() => {}}
          disabled={!hasRecipes || blocked}
          className={hasRecipes ? primaryButton : secondaryButton}
        >
          購物清單
        </button>
        <button
          onClick={onGenerate}
            onTouchStart={() => {}}
          disabled={cannotGenerate}
          className={hasRecipes ? secondaryButton : primaryButton}
        >
          一鍵生成
        </button>
        <button
          onClick={onSave}
            onTouchStart={() => {}}
          disabled={!hasRecipes || blocked || isSaving}
          className={secondaryButton}
        >
          {isSaving ? '保存中...' : '保存'}
        </button>
      </div>
      {missingMainDays.length > 0 && (
        <p role="status" className="w-full text-sm text-[#765C42]">
          第{missingMainDays.join('、')}天欠主菜或完整餐，請先補上才可查看購物清單或保存餐單。
        </p>
      )}
      {isLoadingRecipes ? (
        <p role="status" className="w-full text-sm text-[#3A2010]">正在載入食譜…</p>
      ) : !recipesError && filteredRecipeCount === 0 ? (
        <p role="status" className="w-full text-sm text-[#3A2010]">
          {availableRecipeCount === 0
            ? '暫時沒有可用食譜，請稍後再試。'
            : hasRecipes && !blocked
              ? '目前條件下無法生成新餐單。購物清單及保存餐單只會包含畫面上的菜式。'
              : '沒有食譜符合目前條件，請調整篩選條件。系統不會自動放寬飲食限制。'}
          {noMatches && onAdjustFilters && (
            <button type="button" className={UI.buttonGhost} onClick={onAdjustFilters}>調整篩選條件</button>
          )}
        </p>
      ) : !recipesError && availabilityWarnings.length > 0 ? (
        <div role="status" className="w-full text-sm text-[#3A2010] border-t border-[#DDD0B0] pt-2">
          {availabilityWarnings.map(message => <p key={message}>{message}</p>)}
        </div>
      ) : null}
    </div>
  );
}
