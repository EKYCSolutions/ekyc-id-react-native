import AVFoundation
import EkycID
import ExpoModulesCore

final class ImageNotFoundException: GenericException<String> {
  override var reason: String {
    "No pending EkycID image with id '\(param)' (it was already taken or evicted)"
  }
}

final class DetectorNotInitializedException: GenericException<String> {
  override var reason: String {
    "\(param) is not initialized. Call initialize() first."
  }
}

final class InvalidImageException: Exception, @unchecked Sendable {
  override var reason: String {
    "Could not decode the image bytes"
  }
}

/// Core module: the EkycImage shared object, camera permissions, and the stateless detectors
/// (ports of ekyc-id-flutter's FlutterDocumentDetection / FlutterFaceDetection).
public final class EkycIdReactNativeModule: Module {
  private var documentDetection: DocumentDetection?
  private var faceDetection: FaceCaptureDetection?

  public func definition() -> ModuleDefinition {
    Name("EkycIdReactNative")

    OnDestroy {
      self.documentDetection = nil
      self.faceDetection = nil
    }

    Class("EkycImage", EkycImage.self) {
      // Matches Android, where SharedObject classes must have a constructor.
      Constructor { (bytes: Data) -> EkycImage in
        EkycImage(jpeg: bytes)
      }
      Property("bytes") { (ref: EkycImage) -> ArrayBuffer in
        try ref.arrayBuffer()
      }
      Property("uri") { (ref: EkycImage) -> String in
        try ref.uri()
      }
      Property("size") { (ref: EkycImage) -> Int in
        ref.jpeg.count
      }
    }

    Function("takeImage") { (id: String) -> EkycImage in
      guard let jpeg = EkycImageStore.take(id) else {
        throw ImageNotFoundException(id)
      }
      return EkycImage(jpeg: jpeg)
    }

    // Wraps caller-provided JPEG/PNG bytes so they get a file URI (e.g. for multipart uploads).
    Function("createImage") { (bytes: Data) -> EkycImage in
      return EkycImage(jpeg: bytes)
    }

    // Camera permission, in the PermissionResponse shape Expo modules return.

    AsyncFunction("getCameraPermissionsAsync") { () -> [String: Any] in
      return Self.permissionResponse(AVCaptureDevice.authorizationStatus(for: .video))
    }

    AsyncFunction("requestCameraPermissionsAsync") { (promise: Promise) in
      AVCaptureDevice.requestAccess(for: .video) { _ in
        promise.resolve(Self.permissionResponse(AVCaptureDevice.authorizationStatus(for: .video)))
      }
    }

    // DocumentDetection

    AsyncFunction("documentDetectionInitialize") { (options: [String: Any]) in
      self.documentDetection = DocumentDetection(options: try documentScannerCameraOptions(options))
    }

    AsyncFunction("documentDetectionSetWhiteList") { (whiteList: [String]) in
      guard let detector = self.documentDetection else {
        throw DetectorNotInitializedException("DocumentDetection")
      }
      detector.setWhiteList(try whiteList.map { try objectType($0) })
    }

    AsyncFunction("documentDetectionDetect") { (image: Data) -> [String: Any]? in
      guard let detector = self.documentDetection else {
        throw DetectorNotInitializedException("DocumentDetection")
      }
      guard let uiImage = UIImage(data: image) else { throw InvalidImageException() }
      return try detector.detect(image: uiImage).map { documentScannerResultToDictionary($0) }
    }

    AsyncFunction("documentDetectionDetectWarped") { (image: Data) -> [String: Any]? in
      guard let detector = self.documentDetection else {
        throw DetectorNotInitializedException("DocumentDetection")
      }
      guard let uiImage = UIImage(data: image) else { throw InvalidImageException() }
      return try detector.detectWarped(image: uiImage).map { documentScannerResultToDictionary($0) }
    }

    AsyncFunction("documentDetectionDispose") {
      self.documentDetection = nil
    }

    // FaceDetection

    AsyncFunction("faceDetectionInitialize") { (options: [String: Any]) in
      self.faceDetection = FaceCaptureDetection(options: try faceScannerCameraOptions(options))
    }

    AsyncFunction("faceDetectionDetect") { (image: Data) -> [String: Any]? in
      guard let detector = self.faceDetection else {
        throw DetectorNotInitializedException("FaceDetection")
      }
      guard let uiImage = UIImage(data: image) else { throw InvalidImageException() }
      return livenessFaceToDictionary(try detector.detect(image: uiImage))
    }

    AsyncFunction("faceDetectionDispose") {
      self.faceDetection = nil
    }
  }

  private static func permissionResponse(_ status: AVAuthorizationStatus) -> [String: Any] {
    let name: String
    switch status {
    case .authorized: name = "granted"
    case .denied, .restricted: name = "denied"
    default: name = "undetermined"
    }
    return [
      "status": name,
      "granted": status == .authorized,
      "canAskAgain": status == .notDetermined,
      "expires": "never",
    ]
  }
}

// One module per native view. The controller functions are module functions keyed by a
// JS-assigned `viewId` (like the Flutter plugin's per-view channels), matching Android, where
// Expo's view functions could not resolve Fabric views by their React tag.

final class ScannerViewNotFoundException: GenericException<String> {
  override var reason: String {
    "No EkycID scanner view is mounted with id '\(param)'"
  }
}

/// Mounted scanner views by `viewId` (weak values). Accessed on the main thread only.
enum ScannerViewRegistry {
  private static let views = NSMapTable<NSString, CameraHostView>.strongToWeakObjects()

  static func register(_ viewId: String, _ view: CameraHostView) {
    views.setObject(view, forKey: viewId as NSString)
  }

  static func unregister(_ viewId: String, _ view: CameraHostView) {
    if views.object(forKey: viewId as NSString) === view {
      views.removeObject(forKey: viewId as NSString)
    }
  }

  static func get(_ viewId: String) -> CameraHostView? {
    views.object(forKey: viewId as NSString)
  }

  // JS waits on this (like Flutter's onPlatformViewCreated) before calling start(). A promise
  // instead of a view event: Fabric drops view events sent before React wires up the view's
  // handlers, which lost the event whenever a scanner mounted on a screen's first render.
  private static var mountWaiters: [String: [Promise]] = [:]

  static func whenMounted(_ viewId: String, _ promise: Promise) {
    if get(viewId)?.window != nil {
      promise.resolve()
    } else {
      mountWaiters[viewId, default: []].append(promise)
    }
  }

  static func notifyMounted(_ viewId: String) {
    mountWaiters.removeValue(forKey: viewId)?.forEach { $0.resolve() }
  }
}

public final class EkycIdDocumentScannerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("EkycIdDocumentScanner")
    View(DocumentScannerNativeView.self) {
      Events("onInitialized", "onFrameStatusChanged", "onCurrentSideChanged", "onCaptureCountDownChanged", "onDocumentScanned")
      Prop("viewId") { (view: DocumentScannerNativeView, viewId: String) in
        view.viewId = viewId
      }
    }
    AsyncFunction("whenMounted") { (viewId: String, promise: Promise) in
      ScannerViewRegistry.whenMounted(viewId, promise)
    }.runOnQueue(.main)
    AsyncFunction("start") { (viewId: String, options: [String: Any]) in
      guard let view = ScannerViewRegistry.get(viewId) as? DocumentScannerNativeView else {
        throw ScannerViewNotFoundException(viewId)
      }
      try view.start(options)
    }.runOnQueue(.main)
    AsyncFunction("nextImage") { (viewId: String) in
      (ScannerViewRegistry.get(viewId) as? DocumentScannerNativeView)?.nextImage()
    }.runOnQueue(.main)
    AsyncFunction("reset") { (viewId: String) in
      (ScannerViewRegistry.get(viewId) as? DocumentScannerNativeView)?.reset()
    }.runOnQueue(.main)
    AsyncFunction("dispose") { (viewId: String) in
      (ScannerViewRegistry.get(viewId) as? DocumentScannerNativeView)?.dispose()
    }.runOnQueue(.main)
  }
}

public final class EkycIdFaceScannerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("EkycIdFaceScanner")
    View(FaceScannerNativeView.self) {
      Events("onInitialized", "onFrameStatusChanged", "onCaptureCountDownChanged", "onFaceScanned")
      Prop("viewId") { (view: FaceScannerNativeView, viewId: String) in
        view.viewId = viewId
      }
    }
    AsyncFunction("whenMounted") { (viewId: String, promise: Promise) in
      ScannerViewRegistry.whenMounted(viewId, promise)
    }.runOnQueue(.main)
    AsyncFunction("start") { (viewId: String, options: [String: Any]) in
      guard let view = ScannerViewRegistry.get(viewId) as? FaceScannerNativeView else {
        throw ScannerViewNotFoundException(viewId)
      }
      try view.start(options)
    }.runOnQueue(.main)
    AsyncFunction("nextImage") { (viewId: String) in
      (ScannerViewRegistry.get(viewId) as? FaceScannerNativeView)?.nextImage()
    }.runOnQueue(.main)
    AsyncFunction("dispose") { (viewId: String) in
      (ScannerViewRegistry.get(viewId) as? FaceScannerNativeView)?.dispose()
    }.runOnQueue(.main)
  }
}

public final class EkycIdLivenessDetectionModule: Module {
  public func definition() -> ModuleDefinition {
    Name("EkycIdLivenessDetection")
    View(LivenessDetectionNativeView.self) {
      Events(
        "onInitialized", "onFocusChanged", "onProgressChanged", "onCountDownChanged",
        "onFrameStatusChanged", "onActivePromptChanged", "onLivenessTestCompleted"
      )
      Prop("viewId") { (view: LivenessDetectionNativeView, viewId: String) in
        view.viewId = viewId
      }
    }
    AsyncFunction("whenMounted") { (viewId: String, promise: Promise) in
      ScannerViewRegistry.whenMounted(viewId, promise)
    }.runOnQueue(.main)
    AsyncFunction("start") { (viewId: String, options: [String: Any]) in
      guard let view = ScannerViewRegistry.get(viewId) as? LivenessDetectionNativeView else {
        throw ScannerViewNotFoundException(viewId)
      }
      try view.start(options)
    }.runOnQueue(.main)
    AsyncFunction("nextImage") { (viewId: String) in
      (ScannerViewRegistry.get(viewId) as? LivenessDetectionNativeView)?.nextImage()
    }.runOnQueue(.main)
    AsyncFunction("reset") { (viewId: String) in
      (ScannerViewRegistry.get(viewId) as? LivenessDetectionNativeView)?.reset()
    }.runOnQueue(.main)
    AsyncFunction("dispose") { (viewId: String) in
      (ScannerViewRegistry.get(viewId) as? LivenessDetectionNativeView)?.dispose()
    }.runOnQueue(.main)
  }
}
