// POST /api/export-docx
// Exports standard Word (.docx) lesson plan with applied AI enhancements

import { NextRequest, NextResponse } from 'next/server';
import { generateEnhancedDocx, LessonPlanExportData } from '@/lib/docx-export/docx-generator';

export async function POST(req: NextRequest) {
  try {
    const body: LessonPlanExportData = await req.json();

    if (!body || !body.document) {
      return NextResponse.json(
        { success: false, error: 'Document data is required' },
        { status: 400 }
      );
    }

    const docxBuffer = await generateEnhancedDocx(body);
    const safeFilename = encodeURIComponent(
      (body.document.metadata.filename || 'KHBD_Chuan_Hoa').replace(/\.[^/.]+$/, '') + '_ChuanHoa_AI.docx'
    );

    return new NextResponse(new Uint8Array(docxBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${safeFilename}"; filename*=UTF-8''${safeFilename}`,
        'Content-Length': String(docxBuffer.length),
      },
    });
  } catch (err) {
    console.error('Error generating enhanced DOCX:', err);
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'Xuất file Word thất bại',
      },
      { status: 500 }
    );
  }
}
