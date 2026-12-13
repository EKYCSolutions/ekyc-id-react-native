package com.ekycsolutions.ekycidreactnative

import android.content.Context
import com.ekycsolutions.ekycid.core.models.FrameStatus
import com.ekycsolutions.ekycid.livenessdetection.LivenessDetectionEventListener
import com.ekycsolutions.ekycid.livenessdetection.LivenessDetectionResult
import com.ekycsolutions.ekycid.livenessdetection.LivenessDetectionView
import com.ekycsolutions.ekycid.livenessdetection.cameraview.LivenessPromptType
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher

/** Port of ekyc-id-flutter's FlutterLivenessDetection. */
class LivenessDetectionNativeView(context: Context, appContext: AppContext) : CameraHostView(context, appContext) {
  // See DocumentScannerNativeView for why the SDK listener is a separate object.
  private val onInitialized by EventDispatcher<Map<String, Any?>>()
  private val onFocusChanged by EventDispatcher<Map<String, Any?>>()
  private val onProgressChanged by EventDispatcher<Map<String, Any?>>()
  private val onCountDownChanged by EventDispatcher<Map<String, Any?>>()
  private val onFrameStatusChanged by EventDispatcher<Map<String, Any?>>()
  private val onActivePromptChanged by EventDispatcher<Map<String, Any?>>()
  private val onLivenessTestCompleted by EventDispatcher<Map<String, Any?>>()

  private var scanner: LivenessDetectionView? = null

  private val listener = object : LivenessDetectionEventListener {
    override fun onInitialized() {
      postDelayed({ this@LivenessDetectionNativeView.onInitialized(mapOf()) }, 100)
    }

    override fun onFocusChanged(isFocusing: Boolean) {
      runOnMain { this@LivenessDetectionNativeView.onFocusChanged(mapOf("isFocusing" to isFocusing)) }
    }

    override fun onProgressChanged(progress: Float) {
      runOnMain { this@LivenessDetectionNativeView.onProgressChanged(mapOf("progress" to progress.toDouble())) }
    }

    override fun onCountDownChanged(current: Int, max: Int) {
      runOnMain { this@LivenessDetectionNativeView.onCountDownChanged(mapOf("current" to current, "max" to max)) }
    }

    override fun onFrameStatusChanged(frameStatus: FrameStatus) {
      runOnMain {
        this@LivenessDetectionNativeView.onFrameStatusChanged(mapOf("frameStatus" to frameStatus.name))
      }
    }

    override fun onActivePromptChanged(activePrompt: LivenessPromptType?) {
      // Same 100 ms delay as the Flutter plugin.
      postDelayed({
        this@LivenessDetectionNativeView.onActivePromptChanged(mapOf("prompt" to activePrompt?.name))
      }, 100)
    }

    override fun onLivenessTestCompleted(result: LivenessDetectionResult) {
      val payload = livenessDetectionResultToMap(result)
      runOnMain { this@LivenessDetectionNativeView.onLivenessTestCompleted(payload) }
    }
  }

  fun start(options: Map<String, Any?>) {
    val parsed = livenessDetectionOptions(options)
    dispose()
    val view = LivenessDetectionView(requireActivity("LivenessDetection"))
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
