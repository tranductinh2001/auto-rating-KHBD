# PDF Coordinate Mapping

## 1. Coordinate System

PDF uses a coordinate system where:
- Origin (0, 0) is at the **bottom-left** corner
- X increases to the right
- Y increases upward

However, most web rendering (including PDF.js) converts to:
- Origin (0, 0) at **top-left** corner
- Y increases downward

This document describes how we handle coordinate mapping.

---

## 2. PDF.js Coordinate System

### Internal PDF Coordinates

PDF.js internally works with:
- **User space units** (points by default, 72 points = 1 inch)
- Origin at bottom-left

### Viewport Transformation

When rendering to canvas, PDF.js uses a viewport transformation:

```typescript
const viewport = page.getViewport({ scale: 1.5 });
// viewport.width, viewport.height are in CSS pixels
// viewport.transform contains the transformation matrix
```

### Transformed Coordinates

After viewport transformation:
- Origin moves to top-left
- Units become CSS pixels
- Scale applies

---

## 3. Our Bounding Box Format

We store all bounding boxes in a normalized format:

```typescript
interface BoundingBox {
  x: number;      // X position in PDF points (from left)
  y: number;      // Y position in PDF points (from bottom)
  width: number;  // Width in PDF points
  height: number; // Height in PDF points
}

interface LocatedElement {
  id: string;
  page: number;       // 1-indexed page number
  bbox: BoundingBox; // In PDF point coordinates
  text?: string;
}
```

---

## 4. Coordinate Transformation

### PDF Points → Screen Pixels

```typescript
function pdfToScreen(
  bbox: BoundingBox,
  page: PDFPageProxy,
  scale: number
): { x: number; y: number; width: number; height: number } {
  // Get viewport at the current scale
  const viewport = page.getViewport({ scale });
  
  // PDF coordinates are from bottom-left, viewport is from top-left
  // Need to flip Y axis
  const pageHeight = viewport.height;
  
  return {
    x: bbox.x * scale,
    y: pageHeight - (bbox.y + bbox.height) * scale, // Flip Y
    width: bbox.width * scale,
    height: bbox.height * scale
  };
}
```

### Screen Pixels → PDF Coordinates

```typescript
function screenToPdf(
  screenX: number,
  screenY: number,
  page: PDFPageProxy,
  scale: number
): { x: number; y: number } {
  const viewport = page.getViewport({ scale });
  const pageHeight = viewport.height;
  
  return {
    x: screenX / scale,
    y: (pageHeight - screenY) / scale
  };
}
```

---

## 5. Coordinate Extraction from PDF.js

### Getting Text Item Bounding Boxes

```typescript
async function extractTextItems(page: PDFPageProxy) {
  const textContent = await page.getTextContent();
  
  return textContent.items.map((item, index) => {
    if ('transform' in item && 'width' in item && 'height' in item) {
      // item is TextItem with bounding box
      const transform = item.transform;
      // transform[4] = x, transform[5] = y (position)
      // width and height are in PDF points
      
      return {
        text: item.str,
        x: transform[4],
        y: transform[5] - item.height, // Adjust for text baseline
        width: item.width,
        height: item.height
      };
    }
    return null;
  }).filter(Boolean);
}
```

### Getting Word-Level Bounding Boxes

```typescript
const textContent = await page.getTextContent();

// Each item can contain multiple transform/rect pairs for words
textContent.items.forEach(item => {
  if ('transform' in item) {
    // item.transform is [a, b, c, d, e, f]
    // where [e, f] is the position
    const x = item.transform[4];
    const y = item.transform[5];
  }
});
```

---

## 6. Paragraph Grouping

Text items from PDF.js are often fragmented at word/line level. We need to group them into paragraphs.

### Grouping Algorithm

```typescript
interface TextItem {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

function groupIntoParagraphs(
  items: TextItem[],
  lineGapThreshold: number = 10, // points
  indentThreshold: number = 20   // points
): Paragraph[] {
  // Sort by Y (top to bottom), then X (left to right)
  const sorted = [...items].sort((a, b) => {
    const yDiff = b.y - a.y; // Reverse Y for top-to-bottom
    if (Math.abs(yDiff) > lineGapThreshold) return yDiff;
    return a.x - b.x;
  });
  
  const paragraphs: Paragraph[] = [];
  let currentParagraph: TextItem[] = [];
  let lastY: number | null = null;
  let lastX: number | null = null;
  
  for (const item of sorted) {
    const yDiff = lastY !== null ? Math.abs(item.y - lastY) : 0;
    const xDiff = lastX !== null ? Math.abs(item.x - lastX) : 0;
    
    // Check if this starts a new paragraph
    const isNewLine = yDiff > lineGapThreshold;
    const isLargeIndent = isNewLine && xDiff > indentThreshold && currentParagraph.length > 0;
    const isNormalContinuation = !isNewLine || (xDiff < indentThreshold && lastY !== null);
    
    if (isNewLine && !isLargeIndent && currentParagraph.length > 0) {
      // Same paragraph, new line
      currentParagraph.push(item);
    } else {
      // New paragraph
      if (currentParagraph.length > 0) {
        paragraphs.push(createParagraph(currentParagraph));
      }
      currentParagraph = [item];
    }
    
    lastY = item.y;
    lastX = item.x;
  }
  
  // Add last paragraph
  if (currentParagraph.length > 0) {
    paragraphs.push(createParagraph(currentParagraph));
  }
  
  return paragraphs;
}

function createParagraph(items: TextItem[]): Paragraph {
  const minX = Math.min(...items.map(i => i.x));
  const maxX = Math.max(...items.map(i => i.x + i.width));
  const maxY = Math.max(...items.map(i => i.y + i.height));
  const minY = Math.min(...items.map(i => i.y));
  
  return {
    id: generateId('p'),
    text: items.map(i => i.text).join(' '),
    page: items[0].page,
    bbox: {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY
    }
  };
}
```

---

## 7. Table Cell Coordinates

Tables require special handling because cells may span multiple rows/columns.

### Cell Bounding Box Extraction

```typescript
interface TableCell {
  cellId: string;
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;
  text: string;
  bbox: BoundingBox;
}

// Extract table structure with cell boundaries
async function extractTable(
  page: PDFPageProxy,
  tableRegion: BoundingBox
): Promise<Table> {
  const textContent = await page.getTextContent();
  
  // Filter items within table region
  const tableItems = textContent.items.filter(item => {
    if (!('transform' in item)) return false;
    const x = item.transform[4];
    const y = item.transform[5];
    return (
      x >= tableRegion.x &&
      x <= tableRegion.x + tableRegion.width &&
      y >= tableRegion.y &&
      y <= tableRegion.y + tableRegion.height
    );
  });
  
  // Analyze spatial relationships to determine grid structure
  // ...
  
  return table;
}
```

---

## 8. Annotation Positioning

### Highlight Annotation

```typescript
interface HighlightAnnotation {
  type: 'highlight';
  id: string;
  targetId: string;
  page: number;
  bbox: BoundingBox;
  color: string; // RGBA hex
  opacity: number;
}

// Calculate screen position for rendering
function renderHighlight(
  annotation: HighlightAnnotation,
  page: PDFPageProxy,
  scale: number
): CSSProperties {
  const viewport = page.getViewport({ scale });
  
  // Transform PDF coordinates to screen coordinates
  // PDF Y is from bottom, screen Y is from top
  const screenY = viewport.height - (annotation.bbox.y + annotation.bbox.height) * scale;
  
  return {
    position: 'absolute',
    left: `${annotation.bbox.x * scale}px`,
    top: `${screenY}px`,
    width: `${annotation.bbox.width * scale}px`,
    height: `${annotation.bbox.height * scale}px`,
    backgroundColor: annotation.color,
    opacity: annotation.opacity,
    pointerEvents: 'auto',
    cursor: 'pointer'
  };
}
```

### Comment Marker

```typescript
interface CommentMarker {
  id: string;
  targetId: string;
  page: number;
  position: { x: number; y: number }; // Top-right corner of highlight
  commentCount: number;
}

// Position comment marker at top-right of highlighted area
function renderCommentMarker(
  marker: CommentMarker,
  page: PDFPageProxy,
  scale: number
): CSSProperties {
  const viewport = page.getViewport({ scale });
  
  return {
    position: 'absolute',
    left: `${marker.position.x * scale + 4}px`, // Offset from highlight
    top: `${marker.position.y * scale - 12}px`,
    // ... other styles
  };
}
```

---

## 9. Scroll-to-Annotation

```typescript
function scrollToAnnotation(
  annotation: Annotation,
  pageRef: HTMLDivElement,
  page: PDFPageProxy,
  scale: number
) {
  // Calculate screen position
  const viewport = page.getViewport({ scale });
  const { x, y, width, height } = annotation.bbox;
  
  const screenX = x * scale;
  const screenY = viewport.height - (y + height) * scale;
  
  // Scroll to position with some padding
  const scrollX = screenX - 50;
  const scrollY = screenY - 50;
  
  pageRef.scrollTo({
    left: scrollX,
    top: scrollY,
    behavior: 'smooth'
  });
  
  // Add highlight animation
  pageRef.classList.add('highlight-pulse');
  setTimeout(() => pageRef.classList.remove('highlight-pulse'), 2000);
}
```

---

## 10. Coordinate Validation

### Validation Rules

```typescript
function validateBoundingBox(bbox: BoundingBox, pageSize: { width: number; height: number }): ValidationResult {
  const errors: string[] = [];
  
  if (bbox.x < 0) errors.push('X must be >= 0');
  if (bbox.y < 0) errors.push('Y must be >= 0');
  if (bbox.x + bbox.width > pageSize.width) errors.push('BBox exceeds page width');
  if (bbox.y + bbox.height > pageSize.height) errors.push('BBox exceeds page height');
  if (bbox.width <= 0) errors.push('Width must be > 0');
  if (bbox.height <= 0) errors.push('Height must be > 0');
  
  return {
    valid: errors.length === 0,
    errors
  };
}
```

---

## 11. Debugging Tools

### Coordinate Inspector

```typescript
// Add to annotation layer for debugging
function renderDebugOverlay(
  ctx: CanvasRenderingContext2D,
  bbox: BoundingBox,
  scale: number,
  pageHeight: number
) {
  ctx.save();
  ctx.strokeStyle = 'red';
  ctx.lineWidth = 2;
  
  // Transform PDF coords to canvas coords
  const canvasX = bbox.x * scale;
  const canvasY = pageHeight - (bbox.y + bbox.height) * scale;
  
  ctx.strokeRect(canvasX, canvasY, bbox.width * scale, bbox.height * scale);
  
  // Draw label
  ctx.fillStyle = 'red';
  ctx.font = '12px monospace';
  ctx.fillText(`(${bbox.x}, ${bbox.y})`, canvasX, canvasY - 5);
  
  ctx.restore();
}
```

---

## 12. Known Issues

### 1. Rotated Pages
PDF pages can be rotated. Need to apply inverse rotation before extracting coordinates.

### 2. Skewed Text
Scanned PDFs may have skewed text. Coordinate extraction may be inaccurate.

### 3. Mixed Languages
Vietnamese with diacritics may be split into separate glyphs.

### 4. Table Spanning Cells
Merged cells make row/column detection complex.

---

## Metadata

- **Created:** 2026-08-23
- **Related:** ARCHITECTURE.md, DOCUMENT_IR.md
