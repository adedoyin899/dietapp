import type { NutritionProvider, RecommendationProvider } from '@/core/providers'
import { ruleBasedRecommender } from '@/core/ruleBasedRecommender'
import { staticNutritionProvider } from '@/core/staticNutritionProvider'

/**
 * Composition root — the ONLY place concrete providers are chosen.
 * Stores and components import from here, never from the implementations,
 * so an AIRecommendationProvider can be swapped in by editing two lines.
 */
export const recommendationProvider: RecommendationProvider = ruleBasedRecommender
export const nutritionProvider: NutritionProvider = staticNutritionProvider
