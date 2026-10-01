// Upload API Route

import { NextRequest, NextResponse } from 'next/server';
import { parsePDF, extractTables, validateDocumentIR } from '@/lib/pdf-parser';
import { logger } from '@/lib/utils/logger';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json(
        { success: false, error: 'Only PDF files are supported' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit` },
        { status: 400 }
      );
    }

    logger.info('Processing upload', {
      filename: file.name,
      size: file.size,
    });

    // Read file as ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();

    // Parse PDF
    const parseResult = await parsePDF(arrayBuffer);
    let document = parseResult.document;
    document.metadata.filename = file.name;

    // Extract tables
    const tables = extractTables(parseResult.textItems);
    document.tables = tables;

    // Validate
    const validation = validateDocumentIR(document);
    if (!validation.valid) {
      logger.warn('Document validation warnings', { errors: validation.errors });
    }

    logger.info('Upload processed successfully', {
      documentId: document.documentId,
      pages: document.pages.length,
      paragraphs: document.paragraphs.length,
      tables: document.tables.length,
    });

    return NextResponse.json({
      success: true,
      document,
      rawText: parseResult.rawText,
      textCount: parseResult.textItems.length,
    });
  } catch (error) {
    logger.error('Upload failed', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed',
      },
      { status: 500 }
    );
  }
}
