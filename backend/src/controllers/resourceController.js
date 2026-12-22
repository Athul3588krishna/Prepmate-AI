import mammoth from 'mammoth';
import { createRequire } from 'node:module';
import { Resource } from '../models/Resource.js';
import { chunkText, parseSlides } from '../ai/ragEngine.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

const require = createRequire(import.meta.url);

async function extractTextFromUpload(file) {
  const mime = file.mimetype;
  const name = (file.originalname || '').toLowerCase();

  if (mime === 'application/pdf' || name.endsWith('.pdf')) {
    const pdfParse = require('pdf-parse');
    const parsed = await pdfParse(file.buffer);
    return parsed.text || '';
  }

  if (
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    name.endsWith('.docx')
  ) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return result.value || '';
  }

  // Plain text / markdown / CSV
  return file.buffer.toString('utf8');
}

export const createResource = asyncHandler(async (req, res) => {
  const { title, type = 'study_material', textContent } = req.body;
  let extractedText = (textContent || '').trim();
  let originalFileName = 'pasted-text.txt';
  let mimeType = 'text/plain';
  let fileSize = Buffer.byteLength(extractedText, 'utf8');

  if (req.file) {
    originalFileName = req.file.originalname;
    mimeType = req.file.mimetype;
    fileSize = req.file.size;
    extractedText = (await extractTextFromUpload(req.file)).trim();
  }

  if (!extractedText || extractedText.length < 10) {
    throw new AppError(
      'Resource must contain readable text (at least 10 characters).',
      400,
      'EMPTY_RESOURCE'
    );
  }

  const chunks = chunkText(extractedText);
  const slides = type === 'presentation' ? parseSlides(extractedText) : [];

  const resource = await Resource.create({
    userId: req.user._id,
    title: title || originalFileName,
    type,
    originalFileName,
    mimeType,
    fileSize,
    extractedText: extractedText.slice(0, 120000),
    chunks,
    slides,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Resource uploaded and indexed successfully.',
    data: {
      resource: {
        id: resource._id,
        title: resource.title,
        type: resource.type,
        originalFileName: resource.originalFileName,
        chunksCount: resource.chunks.length,
        slidesCount: resource.slides.length,
        createdAt: resource.createdAt,
      },
    },
  });
});

export const listResources = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id };
  if (req.query.type) {
    filter.type = req.query.type;
  }

  const resources = await Resource.find(filter)
    .select('-extractedText -chunks')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, {
    message: 'Resources retrieved.',
    data: { resources },
  });
});

export const getResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).lean();

  if (!resource) {
    throw new AppError('Resource not found or access denied.', 404, 'RESOURCE_NOT_FOUND');
  }

  return sendSuccess(res, {
    message: 'Resource retrieved.',
    data: { resource },
  });
});

export const deleteResource = asyncHandler(async (req, res) => {
  const deleted = await Resource.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!deleted) {
    throw new AppError('Resource not found or access denied.', 404, 'RESOURCE_NOT_FOUND');
  }

  return sendSuccess(res, {
    message: 'Resource deleted successfully.',
    data: { id: deleted._id },
  });
});
