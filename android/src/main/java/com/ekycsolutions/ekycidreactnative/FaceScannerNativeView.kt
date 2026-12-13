package com.ekycsolutions.ekycidreactnative

import android.content.Context
import com.ekycsolutions.ekycid.core.models.FrameStatus
import com.ekycsolutions.ekycid.facescanner.FaceScannerEventListener
import com.ekycsolutions.ekycid.facescanner.FaceScannerView
import com.ekycsolutions.ekycid.livenessdetection.cameraview.LivenessFace
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher

/** Port of ekyc-id-flutter's FlutterFaceScanner. */
class FaceScannerNativeView(context: Context, appContext: AppContext) : CameraHostView(context, appContext) {
  // See DocumentScannerNativeView for why the SDK listener is a separate object.
  private val onInitialized by EventDispatcher<Map<String, Any?>>()
  private val onFrameStatusChanged by EventDispatcher<Map<String, Any?>>()
  private val onCaptureCountDownChanged by EventDispatcher<Map<String, Any?>>()
  private val onFaceScanned by EventDispatcher<Map<String, Any?>>()

  private var scanner: FaceScannerView? = null

  private val listener = object : FaceScannerEventListener {
    override fun onInitialized() {
      postDelayed({ this@FaceScannerNativeView.onInitialized(mapOf()) }, 100)
    }

    override fun onFrameStatusChanged(frameStatus: FrameStatus) {
      runOnMain { this@FaceScannerNativeView.onFrameStatusChanged(mapOf("frameStatus" to frameStatus.name)) }
    }

    override fun onCaptureCountDownChanged(current: Int, max: Int) {
      runOnMain {
        this@FaceScannerNativeView.onCaptureCountDownChanged(mapOf("current" to current, "max" to max))
      }
    }

    override fun onFaceScanned(face: LivenessFace) {
      val payload = mapOf("face" to livenessFaceToMap(face))
      runOnMain { this@FaceScannerNativeView.onFaceScanned(payload) }
    }
  }

  fun start(options: Map<String, Any?>) {
    val parsed = faceScannerOptions(options)
    dispose()
    val useFrontCamera = options["useFrontCamera"] as? Boolean ?: false
    val view = FaceScannerView(requireActivity("FaceScanner"), useFrontCamera)
    view.addListener(listener)
    attachCamera(view)
    view.start(parsed)
    scanner = view
  }

  fun nextImage() {
    scanner?.nextImage()
  }

  override fun dispose() {
    scanner?.let {
      removeView(it)
      it.stop()
    }
    scanner = null
  }
}
