package com.ekycsolutions.ekycidreactnative

import android.util.Log
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference
import java.util.concurrent.ConcurrentHashMap

// One module per native view. Event names match the Flutter plugin's event types.
//
// The controller functions are module functions keyed by a JS-assigned `viewId` (like the Flutter
// plugin's per-view channel names), not view functions: under Fabric on RN 0.88, Expo's view
// functions failed to resolve the mounted view by its React tag ("Unable to find the ... view with
// tag N") even though the view was mounted with that tag.

class ScannerViewNotFoundException(viewId: String) :
  CodedException("No EkycID scanner view is mounted with id '$viewId'")

/** Mounted scanner views by `viewId`. Accessed on the main thread only. */
object ScannerViewRegistry {
  private val views = ConcurrentHashMap<String, WeakReference<CameraHostView>>()

  fun register(viewId: String, view: CameraHostView) {
    views[viewId] = WeakReference(view)
  }

  fun unregister(viewId: String, view: CameraHostView) {
    views.computeIfPresent(viewId) { _, ref -> if (ref.get() === view) null else ref }
  }

  fun get(viewId: String): CameraHostView? = views[viewId]?.get()

  // JS waits on this (like Flutter's onPlatformViewCreated) before calling start(). A promise
  // instead of a view event: Fabric drops view events sent before React wires up the view's
  // handlers, which lost the event whenever a scanner mounted on a screen's first render.
  private val mountWaiters = HashMap<String, MutableList<Promise>>()

  fun whenMounted(viewId: String, promise: Promise) {
    if (get(viewId)?.isAttachedToWindow == true) {
      promise.resolve(null)
    } else {
      mountWaiters.getOrPut(viewId) { mutableListOf() }.add(promise)
    }
  }

  fun notifyMounted(viewId: String) {
    mountWaiters.remove(viewId)?.forEach { it.resolve(null) }
  }
}

/** Logs the full native stack (JS only sees the message), then rethrows to reject the call. */
private inline fun <R> logFailures(what: String, block: () -> R): R =
  try {
    block()
  } catch (e: Throwable) {
    Log.e("EkycIdReactNative", "$what failed", e)
    throw e
  }

private inline fun <reified T : CameraHostView> requireView(viewId: String): T =
  ScannerViewRegistry.get(viewId) as? T ?: throw ScannerViewNotFoundException(viewId)

private inline fun <reified T : CameraHostView> findView(viewId: String): T? =
  ScannerViewRegistry.get(viewId) as? T

class EkycIdDocumentScannerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EkycIdDocumentScanner")
    View(DocumentScannerNativeView::class) {
      Events(
        "onInitialized",
        "onFrameStatusChanged",
        "onCurrentSideChanged",
        "onCaptureCountDownChanged",
        "onDocumentScanned"
      )
      Prop("viewId") { view: DocumentScannerNativeView, viewId: String -> view.viewId = viewId }
    }
    AsyncFunction("whenMounted") { viewId: String, promise: Promise ->
      ScannerViewRegistry.whenMounted(viewId, promise)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("start") { viewId: String, options: Map<String, Any?> ->
      logFailures("DocumentScanner.start") { requireView<DocumentScannerNativeView>(viewId).start(options) }
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("nextImage") { viewId: String -> findView<DocumentScannerNativeView>(viewId)?.nextImage() }
      .runOnQueue(Queues.MAIN)
    AsyncFunction("reset") { viewId: String -> findView<DocumentScannerNativeView>(viewId)?.reset() }
      .runOnQueue(Queues.MAIN)
    AsyncFunction("dispose") { viewId: String -> findView<DocumentScannerNativeView>(viewId)?.dispose() }
      .runOnQueue(Queues.MAIN)
  }
}

class EkycIdFaceScannerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EkycIdFaceScanner")
    View(FaceScannerNativeView::class) {
      Events(
        "onInitialized",
        "onFrameStatusChanged",
        "onCaptureCountDownChanged",
        "onFaceScanned"
      )
      Prop("viewId") { view: FaceScannerNativeView, viewId: String -> view.viewId = viewId }
    }
    AsyncFunction("whenMounted") { viewId: String, promise: Promise ->
      ScannerViewRegistry.whenMounted(viewId, promise)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("start") { viewId: String, options: Map<String, Any?> ->
      logFailures("FaceScanner.start") { requireView<FaceScannerNativeView>(viewId).start(options) }
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("nextImage") { viewId: String -> findView<FaceScannerNativeView>(viewId)?.nextImage() }
      .runOnQueue(Queues.MAIN)
    AsyncFunction("dispose") { viewId: String -> findView<FaceScannerNativeView>(viewId)?.dispose() }
      .runOnQueue(Queues.MAIN)
  }
}

class EkycIdLivenessDetectionModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EkycIdLivenessDetection")
    View(LivenessDetectionNativeView::class) {
      Events(
        "onInitialized",
        "onFocusChanged",
        "onProgressChanged",
        "onCountDownChanged",
        "onFrameStatusChanged",
        "onActivePromptChanged",
        "onLivenessTestCompleted"
      )
      Prop("viewId") { view: LivenessDetectionNativeView, viewId: String -> view.viewId = viewId }
    }
    AsyncFunction("whenMounted") { viewId: String, promise: Promise ->
      ScannerViewRegistry.whenMounted(viewId, promise)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("start") { viewId: String, options: Map<String, Any?> ->
      logFailures("LivenessDetection.start") { requireView<LivenessDetectionNativeView>(viewId).start(options) }
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("nextImage") { viewId: String -> findView<LivenessDetectionNativeView>(viewId)?.nextImage() }
      .runOnQueue(Queues.MAIN)
    AsyncFunction("reset") { viewId: String -> findView<LivenessDetectionNativeView>(viewId)?.reset() }
      .runOnQueue(Queues.MAIN)
    AsyncFunction("dispose") { viewId: String -> findView<LivenessDetectionNativeView>(viewId)?.dispose() }
      .runOnQueue(Queues.MAIN)
  }
}
