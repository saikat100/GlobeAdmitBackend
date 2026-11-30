import { RequestHandler } from 'express'
import { BlogService } from '../services/blog.service'
import { ApiResponse } from '../utils/response.util'
import type { CreateBlogInput, UpdateBlogInput } from '../validators/blog.validator'

// ─── Blog Controller ───────────────────────────────────────────────────────────

/**
 * GET /blogs
 * Public: paginated published blogs.
 * Query: page, limit, search
 */
export const getBlogs: RequestHandler = async (req, res): Promise<void> => {
  try {
    const result = await BlogService.getAll(req.query as Record<string, unknown>)
    ApiResponse.paginated(
      res,
      result.blogs,
      result.meta.total,
      result.meta.page,
      result.meta.limit,
      'Blogs retrieved successfully',
    )
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve blogs', 500, error)
  }
}

/**
 * GET /blogs/:slug
 * Public: single published blog by slug.
 */
export const getBlogBySlug: RequestHandler = async (req, res): Promise<void> => {
  try {
    const blog = await BlogService.getBySlug(req.params.slug as string)
    ApiResponse.success(res, blog, 'Blog retrieved successfully')
  } catch (error) {
    if (error instanceof Error && error.message === 'Blog not found') {
      ApiResponse.error(res, 'Blog not found', 404)
      return
    }
    ApiResponse.error(res, 'Failed to retrieve blog', 500, error)
  }
}

/**
 * GET /blogs/admin/all
 * Admin: paginated list of all blogs (any status).
 * Query: page, limit, search, status
 */
export const getAdminBlogs: RequestHandler = async (req, res): Promise<void> => {
  try {
    const result = await BlogService.getAllAdmin(req.query as Record<string, unknown>)
    ApiResponse.paginated(
      res,
      result.blogs,
      result.meta.total,
      result.meta.page,
      result.meta.limit,
      'Blogs retrieved successfully',
    )
  } catch (error) {
    ApiResponse.error(res, 'Failed to retrieve blogs', 500, error)
  }
}

/**
 * POST /blogs
 * Admin: create a new blog post.
 * Body: { title, content, excerpt?, thumbnail?, status? }
 */
export const createBlog: RequestHandler = async (req, res): Promise<void> => {
  try {
    const data = req.body as CreateBlogInput
    const blog = await BlogService.create(req.user!.id, data)
    ApiResponse.success(res, blog, 'Blog created successfully', 201)
  } catch (error) {
    ApiResponse.error(res, 'Failed to create blog', 500, error)
  }
}

/**
 * PATCH /blogs/:id
 * Admin: update a blog post.
 * Body: partial fields from createBlog
 */
export const updateBlog: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id as string, 10)
    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid blog ID', 400)
      return
    }

    const data = req.body as UpdateBlogInput
    const blog = await BlogService.update(id, data)
    ApiResponse.success(res, blog, 'Blog updated successfully')
  } catch (error) {
    if (error instanceof Error && error.message === 'Blog not found') {
      ApiResponse.error(res, 'Blog not found', 404)
      return
    }
    ApiResponse.error(res, 'Failed to update blog', 500, error)
  }
}

/**
 * DELETE /blogs/:id
 * Admin: soft-delete a blog post.
 */
export const deleteBlog: RequestHandler = async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id as string, 10)
    if (isNaN(id)) {
      ApiResponse.error(res, 'Invalid blog ID', 400)
      return
    }

    await BlogService.delete(id)
    ApiResponse.success(res, null, 'Blog deleted successfully')
  } catch (error) {
    if (error instanceof Error && error.message === 'Blog not found') {
      ApiResponse.error(res, 'Blog not found', 404)
      return
    }
    ApiResponse.error(res, 'Failed to delete blog', 500, error)
  }
}
