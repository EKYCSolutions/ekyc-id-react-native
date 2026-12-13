package com.ekycsolutions.ekycidreactnative

import android.content.Context
import com.ekycsolutions.ekycid.core.models.FrameStatus
import com.ekycsolutions.ekycid.documentscanner.DocumentScannerEventListener
import com.ekycsolutions.ekycid.documentscanner.DocumentScannerResult
import com.ekycsolutions.ekycid.documentscanner.DocumentScannerView
import com.ekycsolutions.ekycid.documentscanner.DocumentSide
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher

/** Port of ekyc-id-flutter's FlutterDocumentScanner: same methods, same event names. */
class DocumentScannerNativeView(context: Context, appContext: AppContext) : CameraHostView(context, appContext) {
  // Event names come from the property names, which match the SDK listener's method names,
  // so the listener lives in a separate object below.
  private val onInitialized by EventDispatcher<Map<String, Any?>>()
  private val onFrameStatusChanged by EventDispatcher<Map<String, Any?>>()
  private val onCurrentSideChanged by EventDispatcher<Map<String, Any?>>()
  private val onCaptureCountDownChanged by EventDispatcher<Map<String, Any?>>()
  private val onDocumentScanned by EventDispatcher<Map<String, Any?>>()

  private var scanner: DocumentScannerView? = null

  private val listener = object : DocumentScannerEventListener {
    override fun onInitialized() {
      // Same 100 ms delay as the Flutter plugin, so the camera surface is up before JS reacts.
      postDelayed({ this@DocumentScannerNativeView.onInitialized(mapOf()) }, 100)
    }

    override fun onFrameStatusChanged(frameStatus: FrameStatus) {
      runOnMain { this@DocumentScannerNativeView.onFrameStatusChanged(mapOf("frameStatus" to frameStatus.name)) }
    }

    override fun onCurrentSideChanged(currentSide: DocumentSide) {
      runOnMain { this@DocumentScannerNativeView.onCurrentSideChanged(mapOf("side" to currentSide.name)) }
    }

    override fun onCaptureCountDownChanged(current: Int, max: Int) {
      runOnMain {
        this@DocumentScannerNativeView.onCaptureCountDownChanged(mapOf("current" to current, "max" to max))
      }
    }

    override fun onDocumentScanned(mainSide: DocumentScannerResult, secondarySide: DocumentScannerResult?) {
      val payload = mapOf(
        "mainSide" to documentScannerResultToMap(context, mainSide),
        "secondarySide" to secondarySide?.let { documentScannerResultToMap(context, it) },
      )
      runOnMain { this@DocumentScannerNativeView.onDocumentScanned(payload) }
    }
  }

  fun start(options: Map<String, Any?>) {
    val parsed = documentScannerOptions(options)
    dispose()
    val view = DocumentScannerView(requireActivity("DocumentScanner"))
    view.addListener(listener)
    attachCamera(view)
    view.start(parsed)
    scanner = view
  }

  fun nextImage() {
    scanner?.nextImage()
  }

  fun reset() {
    scanner?.reset()
  }

  override fun dispose() {
    scanner?.let {
      removeView(it)
      it.stop()
    }
    scanner = null
  }
}
