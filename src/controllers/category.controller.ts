import { RequestHandler } from 'express'
import { categoryService } from '../services/category.service'
import { ApiResponse } from '../utils/response.util'

// ─── Category Controller ───────────────────────────────────────────────────────

/**
 * GET /api/categories
 * Public – returns all active categories with service counts.
 */
export const getAllCategories: RequestHandler = async (_req, res): Promise<void> => {
  try {
    const categories = await categoryService.getAll()
    ApiResponse.success(res, categories, 'Categories retrieved successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve categories', 500, error)
  }
}

/**
 * GET /api/categories/:id
 * Public – returns a single category with service count.
 */
export const getCategoryById: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10)

    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid category ID', 400)
      return
    }

    const category = await categoryService.getById(id)

    if (!category) {
      ApiResponse.error(res, 'Category not found', 404)
      return
    }

    ApiResponse.success(res, category, 'Category retrieved successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve category', 500, error)
  }
}

/**
 * POST /api/categories
 * Admin only – create a new category.
 * Body is pre-validated by the validate middleware (createCategorySchema).
 */
export const createCategory: RequestHandler = async (req, res): Promise<void> => {
  try {
    const category = await categoryService.create(req.body)
    ApiResponse.success(res, category, 'Category created successfully', 201)
  } catch (error) {
    ApiResponse.error(res, 'Failed to create category', 500, error)
  }
}

/**
 * PATCH /api/categories/:id
 * Admin only – update an existing category.
 * Body is pre-validated by the validate middleware (updateCategorySchema).
 */
export const updateCategory: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10)

    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid category ID', 400)
      return
    }

    const category = await categoryService.update(id, req.body)

    if (!category) {
      ApiResponse.error(res, 'Category not found', 404)
      return
    }

    ApiResponse.success(res, category, 'Category updated successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to update category', 500, error)
  }
}

/**
 * DELETE /api/categories/:id
 * Admin only – delete a category (only if no active services).
 */
export const deleteCategory: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10)

    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid category ID', 400)
      return
    }

    const result = await categoryService.delete(id)

    if (!result.deleted) {
      if (result.reason === 'not_found') {
        ApiResponse.error(res, 'Category not found', 404)
        return
      }

      if (result.reason === 'has_active_services') {
        ApiResponse.error(
          res,
          `Cannot delete category: it has ${result.count} active service(s). Deactivate or reassign them first.`,
          409,
        )
        return
      }
    }

    ApiResponse.success(res, null, 'Category deleted successfully')
  } catch (error) {
    ApiResponse.error(res, 'Failed to delete category', 500, error)
  }
}
