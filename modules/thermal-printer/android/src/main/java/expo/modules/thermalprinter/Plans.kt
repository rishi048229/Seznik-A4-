package expo.modules.thermalprinter

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.DashPathEffect
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfRenderer
import java.text.DateFormat
import java.util.Date
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Construction plans and other large drawings.
 *
 * tile: prints the drawing at true size across numbered A4 sheets that overlap, so they
 *       can be taped together on site.
 * fit:  shrinks the whole drawing onto one A4 sheet with a title block, the new scale and
 *       a scale bar.
 */
object Plans {
  /** Printable width of the 216 mm roll. */
  const val SHEET_W_MM = 208.0
  const val SHEET_H_MM = 297.0
  /** Drawing area on a tile; the rest is the label strip. */
  const val TILE_CONTENT_H_MM = 285.0
  const val FIT_TITLE_MM = 36.0

  data class Spec(
    val page: Int,
    val mode: String,
    /** Real width of the source drawing in mm, in its own (unrotated) orientation. */
    val sourceWidthMm: Double,
    val overlapMm: Double,
    /** 100 for a 1:100 drawing; 0 when unknown. */
    val scale: Int,
    val title: String,
    val rotate: Boolean,
    val north: Boolean
  )

  data class Layout(
    val planWidthMm: Double,
    val planHeightMm: Double,
    val cols: Int,
    val rows: Int,
    /** Fit mode: printed size as a fraction of real size. */
    val fitRatio: Double
  ) {
    val sheets get() = cols * rows
  }

  /** Source size in its own units (PDF points or image pixels). */
  fun sourceSize(doc: Doc, page: Int): Pair<Double, Double> = when (doc) {
    is Doc.Pdf -> doc.renderer.openPage(page.coerceIn(0, doc.pageCount - 1)).use { it.width.toDouble() to it.height.toDouble() }
    is Doc.Image -> doc.width.toDouble() to doc.height.toDouble()
  }

  fun layout(doc: Doc, spec: Spec): Layout {
    val (w, h) = sourceSize(doc, spec.page)
    val mmPerUnit = spec.sourceWidthMm / w
    val planW = (if (spec.rotate) h else w) * mmPerUnit
    val planH = (if (spec.rotate) w else h) * mmPerUnit
    val overlap = spec.overlapMm.coerceIn(0.0, 40.0)
    val cols = count(planW, SHEET_W_MM, overlap)
    val rows = count(planH, TILE_CONTENT_H_MM, overlap)
    val fitArea = SHEET_H_MM - FIT_TITLE_MM - 4
    val fitRatio = min(SHEET_W_MM / planW, fitArea / planH)
    return Layout(planW, planH, cols, rows, fitRatio)
  }

  private fun count(total: Double, sheet: Double, overlap: Double): Int {
    if (total <= sheet) return 1
    return max(1, ceil((total - overlap) / (sheet - overlap)).toInt())
  }

  /** Matrix from source units to plan millimetres (after the optional 90° turn). */
  private fun baseMatrix(doc: Doc, spec: Spec): Matrix {
    val (w, h) = sourceSize(doc, spec.page)
    val s = (spec.sourceWidthMm / w).toFloat()
    return Matrix().apply {
      setScale(s, s)
      if (spec.rotate) {
        postRotate(90f)
        postTranslate((h * s).toFloat(), 0f)
      }
    }
  }

  /** Draws the plan through `toDots` (plan mm → bitmap pixels) into `target`. */
  private fun drawPlan(doc: Doc, spec: Spec, target: Bitmap, toDots: Matrix) {
    val matrix = Matrix(baseMatrix(doc, spec)).apply { postConcat(toDots) }
    when (doc) {
      is Doc.Pdf -> doc.renderer.openPage(spec.page).use { page ->
        page.render(target, null, matrix, PdfRenderer.Page.RENDER_MODE_FOR_PRINT)
      }
      is Doc.Image -> drawImageRegion(doc, target, matrix)
    }
  }

  /** Decodes only the part of a (possibly huge) photo that lands on `target`. */
  private fun drawImageRegion(doc: Doc.Image, target: Bitmap, uprightToDots: Matrix) {
    val inverse = Matrix()
    if (!uprightToDots.invert(inverse)) return
    val area = RectF(0f, 0f, target.width.toFloat(), target.height.toFloat())
    inverse.mapRect(area)
    val region = doc.storedRect(area.left, area.top, area.right, area.bottom)
    if (region.width() <= 0 || region.height() <= 0) return
    val dotsPerPixel = uprightToDots.mapRadius(1f)
    var sample = 1
    while (dotsPerPixel * sample * 2 <= 1f) sample *= 2
    val decoder = doc.regionDecoder()
    val piece = try {
      decoder.decodeRegion(region, BitmapFactory.Options().apply { inSampleSize = sample })
    } finally {
      decoder.recycle()
    } ?: return
    val matrix = Matrix().apply {
      setScale(sample.toFloat(), sample.toFloat())
      postTranslate(region.left.toFloat(), region.top.toFloat())
      postConcat(doc.uprightMatrix())
      postConcat(uprightToDots)
    }
    Canvas(target).drawBitmap(piece, matrix, Paint(Paint.FILTER_BITMAP_FLAG))
    piece.recycle()
  }

  /** One sheet of a tiled plan, `widthDots` across. Sheets are numbered row by row. */
  fun renderTile(doc: Doc, spec: Spec, layout: Layout, index: Int, widthDots: Int): Bitmap {
    val k = (widthDots / SHEET_W_MM).toFloat()
    val sheet = blank(widthDots, (SHEET_H_MM * k).roundToInt())
    val contentH = (TILE_CONTENT_H_MM * k).roundToInt()
    val row = index / layout.cols
    val col = index % layout.cols
    val overlap = spec.overlapMm.coerceIn(0.0, 40.0)
    val x0 = col * (SHEET_W_MM - overlap)
    val y0 = row * (TILE_CONTENT_H_MM - overlap)

    val content = blank(widthDots, contentH)
    drawPlan(doc, spec, content, Matrix().apply {
      setTranslate(-x0.toFloat(), -y0.toFloat())
      postScale(k, k)
    })
    val canvas = Canvas(sheet)
    canvas.drawBitmap(content, 0f, 0f, null)
    content.recycle()

    val ink = paint(k * 0.25f)
    val dashed = paint(k * 0.3f).apply { pathEffect = DashPathEffect(floatArrayOf(k * 3, k * 2), 0f) }
    // Overlap guides: the next sheet's edge goes on the dashed line.
    if (col < layout.cols - 1) {
      val x = ((SHEET_W_MM - overlap) * k).toFloat()
      canvas.drawLine(x, 0f, x, contentH.toFloat(), dashed)
    }
    if (row < layout.rows - 1) {
      val y = ((TILE_CONTENT_H_MM - overlap) * k).toFloat()
      canvas.drawLine(0f, y, widthDots.toFloat(), y, dashed)
    }
    // Registration crosses at the content corners.
    for ((cx, cy) in listOf(4f to 4f, SHEET_W_MM.toFloat() - 4f to 4f, 4f to TILE_CONTENT_H_MM.toFloat() - 4f, SHEET_W_MM.toFloat() - 4f to TILE_CONTENT_H_MM.toFloat() - 4f)) {
      canvas.drawLine((cx - 2.5f) * k, cy * k, (cx + 2.5f) * k, cy * k, ink)
      canvas.drawLine(cx * k, (cy - 2.5f) * k, cx * k, (cy + 2.5f) * k, ink)
    }
    canvas.drawLine(0f, contentH.toFloat(), widthDots.toFloat(), contentH.toFloat(), ink)

    // Label strip: sheet name, position, mini map.
    val name = sheetName(row, col)
    val stripTop = contentH + k * 1.5f
    val big = text(k * 6.5f, bold = true)
    canvas.drawText(name, k * 3, stripTop + k * 6.8f, big)
    val small = text(k * 2.6f)
    val scaleText = if (spec.scale > 0) "Scale 1:${spec.scale} at 100%" else "Printed at true size"
    canvas.drawText(
      "Row ${rowLetter(row)} · Column ${col + 1} · sheet ${index + 1} of ${layout.sheets}",
      k * 22,
      stripTop + k * 3.6f,
      small
    )
    canvas.drawText(
      "${spec.title.ifBlank { "Plan" }} · $scaleText · overlap ${overlap.roundToInt()} mm",
      k * 22,
      stripTop + k * 7.4f,
      small
    )
    drawMiniMap(canvas, layout, row, col, RectF(SHEET_W_MM.toFloat() * k - k * 26, stripTop, SHEET_W_MM.toFloat() * k - k * 3, stripTop + k * 8.5f), k)
    sheet.setHasAlpha(false)
    return sheet
  }

  /** The whole plan on one A4 sheet with a title block and scale bar. */
  fun renderFit(doc: Doc, spec: Spec, layout: Layout, widthDots: Int): Bitmap {
    val k = (widthDots / SHEET_W_MM).toFloat()
    val sheet = blank(widthDots, (SHEET_H_MM * k).roundToInt())
    val ratio = layout.fitRatio
    val printedW = layout.planWidthMm * ratio
    val printedH = layout.planHeightMm * ratio
    val areaH = SHEET_H_MM - FIT_TITLE_MM - 4
    val offX = (SHEET_W_MM - printedW) / 2
    val offY = 2 + (areaH - printedH) / 2

    val area = blank(widthDots, (areaH * k + 2 * k).roundToInt())
    drawPlan(doc, spec, area, Matrix().apply {
      setScale((ratio * k).toFloat(), (ratio * k).toFloat())
      postTranslate((offX * k).toFloat(), (offY * k).toFloat())
    })
    val canvas = Canvas(sheet)
    canvas.drawBitmap(area, 0f, 0f, null)
    area.recycle()

    val ink = paint(k * 0.35f)
    canvas.drawRect((offX * k).toFloat(), (offY * k).toFloat(), ((offX + printedW) * k).toFloat(), ((offY + printedH) * k).toFloat(), paint(k * 0.2f))

    // Title block.
    val top = ((SHEET_H_MM - FIT_TITLE_MM) * k).toFloat()
    val box = RectF(k * 2, top, (SHEET_W_MM.toFloat() - 2) * k, (SHEET_H_MM.toFloat() - 3) * k)
    canvas.drawRect(box, ink)
    canvas.drawText(spec.title.ifBlank { "Site plan" }, box.left + k * 4, box.top + k * 9, text(k * 6f, bold = true))

    val small = text(k * 3f)
    val printedScale = if (spec.scale > 0) (spec.scale / ratio).roundToInt() else 0
    val scaleLine = if (printedScale > 0) {
      "Scale 1:$printedScale on this A4 (drawing 1:${spec.scale})"
    } else {
      "Not to scale · printed at ${(ratio * 100).roundToInt()}% of the original"
    }
    canvas.drawText(scaleLine, box.left + k * 4, box.top + k * 16, small)
    canvas.drawText(DateFormat.getDateInstance(DateFormat.MEDIUM).format(Date()), box.left + k * 4, box.bottom - k * 4, small)

    if (printedScale > 0) {
      drawScaleBar(canvas, printedScale, box.left + k * 70, box.top + k * 22, k)
    }
    if (spec.north) {
      drawNorth(canvas, box.right - k * 14, box.top + k * 18, k)
    }
    sheet.setHasAlpha(false)
    return sheet
  }

  private fun drawScaleBar(canvas: Canvas, scale: Int, left: Float, top: Float, k: Float) {
    // Largest "nice" real length whose bar fits in 60 mm on paper.
    val nice = doubleArrayOf(0.1, 0.2, 0.5, 1.0, 2.0, 5.0, 10.0, 20.0, 50.0, 100.0, 200.0, 500.0, 1000.0, 2000.0, 5000.0)
    var metres = nice.first()
    for (value in nice) if (value * 1000 / scale <= 60) metres = value
    val barMm = (metres * 1000 / scale).toFloat()
    val h = k * 2.2f
    val segment = barMm / 4 * k
    val fill = Paint().apply { color = Color.BLACK; style = Paint.Style.FILL }
    val ink = paint(k * 0.3f)
    for (i in 0 until 4) {
      val rect = RectF(left + i * segment, top, left + (i + 1) * segment, top + h)
      if (i % 2 == 0) canvas.drawRect(rect, fill) else canvas.drawRect(rect, ink)
    }
    val small = text(k * 2.6f)
    canvas.drawText("0", left - k * 0.8f, top + h + k * 3.6f, small)
    val label = if (metres < 1) "${(metres * 100).roundToInt()} cm" else "${formatMetres(metres)} m"
    canvas.drawText(label, left + barMm * k - k * 2, top + h + k * 3.6f, small)
  }

  private fun formatMetres(value: Double) = if (value % 1.0 == 0.0) value.toInt().toString() else value.toString()

  private fun drawNorth(canvas: Canvas, cx: Float, cy: Float, k: Float) {
    val path = Path().apply {
      moveTo(cx, cy - k * 9)
      lineTo(cx + k * 4, cy + k * 4)
      lineTo(cx, cy + k * 1.5f)
      lineTo(cx - k * 4, cy + k * 4)
      close()
    }
    canvas.drawPath(path, Paint().apply { color = Color.BLACK; style = Paint.Style.FILL; isAntiAlias = true })
    val label = text(k * 4f, bold = true).apply { textAlign = Paint.Align.CENTER }
    canvas.drawText("N", cx, cy + k * 10, label)
  }

  private fun drawMiniMap(canvas: Canvas, layout: Layout, row: Int, col: Int, box: RectF, k: Float) {
    val cell = min(box.width() / layout.cols, box.height() / layout.rows)
    val left = box.right - cell * layout.cols
    val fill = Paint().apply { color = Color.BLACK; style = Paint.Style.FILL }
    val ink = paint(k * 0.2f)
    for (r in 0 until layout.rows) {
      for (c in 0 until layout.cols) {
        val rect = RectF(left + c * cell, box.top + r * cell, left + (c + 1) * cell, box.top + (r + 1) * cell)
        canvas.drawRect(rect, if (r == row && c == col) fill else ink)
      }
    }
  }

  fun sheetName(row: Int, col: Int) = "${rowLetter(row)}${col + 1}"

  private fun rowLetter(row: Int): String {
    var n = row
    val out = StringBuilder()
    do {
      out.insert(0, ('A' + n % 26))
      n = n / 26 - 1
    } while (n >= 0)
    return out.toString()
  }

  private fun blank(width: Int, height: Int): Bitmap =
    Bitmap.createBitmap(width, max(1, height), Bitmap.Config.ARGB_8888).apply { eraseColor(Color.WHITE) }

  private fun paint(width: Float) = Paint().apply {
    color = Color.BLACK
    style = Paint.Style.STROKE
    strokeWidth = width
    isAntiAlias = true
  }

  private fun text(size: Float, bold: Boolean = false) = Paint().apply {
    color = Color.BLACK
    textSize = size
    isAntiAlias = true
    typeface = Typeface.create(Typeface.SANS_SERIF, if (bold) Typeface.BOLD else Typeface.NORMAL)
  }
}
