import type { RecipeDetailContentProps } from '@/components/RecipeDetailContent';
type DetailRecipe = NonNullable<RecipeDetailContentProps['recipe']>;
import Modal from '@/components/ui/Modal'
import RecipeDetailContent from './RecipeDetailContent'
import { useRouter } from 'next/router'

interface RecipeDetailModalProps {
  isOpen: boolean
  onClose: () => void
  recipe?: DetailRecipe | null
  loading?: boolean
  error?: string | null
  isFavorite?: boolean
  favoriteLoading?: boolean
  onFavoriteClick?: () => void | Promise<void>
}

export default function RecipeDetailModal({ 
  isOpen, 
  onClose, 
  recipe, 
  loading,
  isFavorite = false,
  favoriteLoading,
  onFavoriteClick
}: RecipeDetailModalProps) {
  const router = useRouter()
  
  const handleViewFullRecipe = () => {
    const slug = typeof recipe?.slug === 'string' ? recipe.slug.trim() : '';
    const target = slug || (recipe?.id != null ? String(recipe.id).trim() : '');
    if (target) {
      router.push(`/recipes/${encodeURIComponent(target)}`);
    }
  };
  
  // Custom header with preview badge
  const modalHeader = (
    <span className="text-xs text-[#AA7A50] bg-[#FFF9E6] px-2 py-0.5 rounded">預覽模式</span>
  )
  
  // Floating CTA button - positioned absolutely in modal
  const floatingButton = (
    <button 
      onClick={handleViewFullRecipe}
      className="bg-[#9B6035] hover:bg-[#8a5530] text-white px-4 py-2.5 rounded-full font-medium cursor-pointer transition-colors shadow-lg flex items-center gap-2"
      style={{
        boxShadow: '0 4px 20px rgba(155, 96, 53, 0.4)'
      }}
    >
      查看完整食譜
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
      </svg>
    </button>
  )
  
  return (
    <Modal 
      isOpen={isOpen} 
      title="" 
      onClose={onClose} 
      maxWidth="900px"
      header={modalHeader}
      floating={floatingButton}
    >
      <RecipeDetailContent 
        recipe={recipe ?? null}
        isLoading={loading} 
        isFavorite={isFavorite}
        favoriteLoading={favoriteLoading}
        onFavoriteClick={onFavoriteClick}
      />
    </Modal>
  )
}
