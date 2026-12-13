import EkycID
import ExpoModulesCore
import UIKit

// Ports of ekyc-id-flutter's FlutterDocumentScanner / FlutterFaceScanner / FlutterLivenessDetection.
// Same methods, same event names. SDK callbacks are forwarded on the main queue.
// Dispatchers are named emitX because the SDK listener protocols already use onX method names.

final class DocumentScannerNativeView: CameraHostView, DocumentScannerEventListener {
  let emitInitialized = EventDispatcher("onInitialized")
  let emitFrameStatusChanged = EventDispatcher("onFrameStatusChanged")
  let emitCurrentSideChanged = EventDispatcher("onCurrentSideChanged")
  let emitCaptureCountDownChanged = EventDispatcher("onCaptureCountDownChanged")
  let emitDocumentScanned = EventDispatcher("onDocumentScanned")

  private var scanner: DocumentScannerView?

  func start(_ options: [String: Any]) throws {
    let parsed = try documentScannerOptions(options)
    dispose()
    let view = DocumentScannerView(frame: initialCameraFrame)
    view.addListener(self)
    attachCamera(view)
    view.start(options: parsed)
    scanner = view
  }

  func nextImage() { scanner?.nextImage() }
  func reset() { scanner?.reset() }

  func dispose() {
    scanner?.stop()
    scanner?.removeFromSuperview()
    scanner = nil
  }

  override func removeFromSuperview() {
    dispose()
    super.removeFromSuperview()
  }

  func onInitialized() {
    DispatchQueue.main.async { self.emitInitialized() }
  }

  func onFrameStatusChanged(_ frameStatus: FrameStatus) {
    DispatchQueue.main.async { self.emitFrameStatusChanged(["frameStatus": frameStatus.rawValue]) }
  }

  func onCurrentSideChanged(_ currentSide: DocumentSide) {
    DispatchQueue.main.async { self.emitCurrentSideChanged(["side": currentSide.rawValue]) }
  }

  func onCaptureCountDownChanged(current: Int, max: Int) {
    DispatchQueue.main.async { self.emitCaptureCountDownChanged(["current": current, "max": max]) }
  }

  func onDocumentScanned(mainSide: DocumentScannerResult, secondarySide: DocumentScannerResult?) {
    let payload = compact([
      "mainSide": documentScannerResultToDictionary(mainSide),
      "secondarySide": secondarySide.map { documentScannerResultToDictionary($0) },
    ])
    DispatchQueue.main.async { self.emitDocumentScanned(payload) }
  }
}

final class FaceScannerNativeView: CameraHostView, FaceScannerEventListener {
  let emitInitialized = EventDispatcher("onInitialized")
  let emitFrameStatusChanged = EventDispatcher("onFrameStatusChanged")
  let emitCaptureCountDownChanged = EventDispatcher("onCaptureCountDownChanged")
  let emitFaceScanned = EventDispatcher("onFaceScanned")

  private var scanner: FaceScannerView?

  func start(_ options: [String: Any]) throws {
    let parsed = try faceScannerOptions(options)
    dispose()
    let useFrontCamera = options["useFrontCamera"] as? Bool ?? false
    let view = FaceScannerView(frame: initialCameraFrame, useFrontCamera: useFrontCamera)
    view.addListener(self)
    attachCamera(view)
    view.start(options: parsed)
    scanner = view
  }

  func nextImage() { scanner?.nextImage() }

  func dispose() {
    scanner?.stop()
    scanner?.removeFromSuperview()
    scanner = nil
  }

  override func removeFromSuperview() {
    dispose()
    super.removeFromSuperview()
  }

  func onInitialized() {
    DispatchQueue.main.async { self.emitInitialized() }
  }

  func onFrameStatusChanged(_ frameStatus: FrameStatus) {
    DispatchQueue.main.async { self.emitFrameStatusChanged(["frameStatus": frameStatus.rawValue]) }
  }

  func onCaptureCountDownChanged(current: Int, max: Int) {
    DispatchQueue.main.async { self.emitCaptureCountDownChanged(["current": current, "max": max]) }
  }

  func onFaceScanned(_ face: LivenessFace) {
    let payload = compact(["face": livenessFaceToDictionary(face)])
    DispatchQueue.main.async { self.emitFaceScanned(payload) }
  }
}

final class LivenessDetectionNativeView: CameraHostView, LivenessDetectionEventListener {
  let emitInitialized = EventDispatcher("onInitialized")
  let emitFocusChanged = EventDispatcher("onFocusChanged")
  let emitProgressChanged = EventDispatcher("onProgressChanged")
  let emitCountDownChanged = EventDispatcher("onCountDownChanged")
  let emitFrameStatusChanged = EventDispatcher("onFrameStatusChanged")
  let emitActivePromptChanged = EventDispatcher("onActivePromptChanged")
  let emitLivenessTestCompleted = EventDispatcher("onLivenessTestCompleted")

  private var scanner: LivenessDetectionView?

  func start(_ options: [String: Any]) throws {
    let parsed = try livenessDetectionOptions(options)
    dispose()
    let view = LivenessDetectionView(frame: initialCameraFrame)
    view.addListener(self)
    attachCamera(view)
    view.start(options: parsed)
    scanner = view
  }

  func nextImage() { scanner?.nextImage() }
  func reset() { scanner?.reset() }

  func dispose() {
    scanner?.stop()
    scanner?.removeFromSuperview()
    scanner = nil
  }

  override func removeFromSuperview() {
    dispose()
    super.removeFromSuperview()
  }

  func onInitialized() {
    DispatchQueue.main.async { self.emitInitialized() }
  }

  func onFocusChanged(_ isFocusing: Bool) {
    DispatchQueue.main.async { self.emitFocusChanged(["isFocusing": isFocusing]) }
  }

  func onProgressChanged(_ progress: Float) {
    DispatchQueue.main.async { self.emitProgressChanged(["progress": Double(progress)]) }
  }

  func onCountDownChanged(current: Int, max: Int) {
    DispatchQueue.main.async { self.emitCountDownChanged(["current": current, "max": max]) }
  }

  func onFrameStatusChanged(_ frameStatus: FrameStatus) {
    DispatchQueue.main.async { self.emitFrameStatusChanged(["frameStatus": frameStatus.rawValue]) }
  }

  func onActivePromptChanged(_ activePrompt: LivenessPromptType?) {
    // The Flutter bridge sent "\(activePrompt)" here, i.e. "Optional(EkycID.LivenessPromptType.X)",
    // and stripped it in Dart. Send the plain case name instead (missing key = no active prompt).
    let payload = compact(["prompt": activePrompt?.rawValue])
    DispatchQueue.main.async { self.emitActivePromptChanged(payload) }
  }

  func onLivenessTestCompleted(_ result: LivenessDetectionResult) {
    let payload = livenessDetectionResultToDictionary(result)
    DispatchQueue.main.async { self.emitLivenessTestCompleted(payload) }
  }
}
